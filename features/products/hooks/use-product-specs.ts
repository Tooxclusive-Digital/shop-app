import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

export type ProductSpec = {
  id: string;
  productId: string;
  /** Storefront block: "dimensions", "layers"…, or null for ungrouped. */
  group: string | null;
  key: string;
  label: string;
  value: string;
  unit: string | null;
  position: number;
};

/** What a save sends; the backend derives `key` from the label. */
export type ProductSpecInput = {
  group: string | null;
  label: string;
  value: string;
  unit: string | null;
  position: number;
};

export type DimensionsImage = { url: string };

/**
 * The groups a spec can belong to, as admin's spec-groups: a fixed set so
 * the storefront knows what it's rendering ("dimensions" a size table,
 * "layers" an ordered list, the rest a label/value table). Anything else
 * is typed in under Other and renders as the generic table.
 */
export const SPEC_GROUPS = [
  { value: "dimensions", label: "Dimensions" },
  { value: "layers", label: "Layers" },
  { value: "materials", label: "Materials" },
  { value: "performance", label: "Performance" },
  { value: "care", label: "Care" },
] as const;

export const isKnownSpecGroup = (group: string) =>
  SPEC_GROUPS.some((g) => g.value === group);

/** The types the backend accepts for a diagram. */
const DIAGRAM_TYPES = ["image/webp", "image/png", "image/jpeg"];

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

/** A product's specifications, saved as a whole set (admin's PUT). */
export function useProductSpecs(productId: string) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const qc = useQueryClient();
  const queryKey = ["product-specs", productId];

  const query = useQuery({
    queryKey,
    enabled: enabled && !!productId,
    queryFn: async () => {
      const res = await axios.get(`/api/catalog/products/${productId}/specs`);
      return (res.data.data ?? res.data ?? []) as ProductSpec[];
    },
  });

  const save = useMutation({
    mutationFn: async (specs: ProductSpecInput[]) => {
      const res = await axios.put(`/api/catalog/products/${productId}/specs`, {
        specs,
      });
      return (res.data.data ?? res.data) as ProductSpec[];
    },
    onSuccess: (saved) => {
      qc.setQueryData(queryKey, saved);
    },
  });

  return { ...query, specs: query.data ?? [], save };
}

/**
 * The product's dimensions diagram (admin #129): one image shown with the
 * Dimensions specs on the storefront. Uploading or removing it saves
 * straight away, apart from the specs' Save: the file is already up, so
 * holding it back would only add a step to forget.
 */
export function useDimensionsImage(productId: string) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();
  const qc = useQueryClient();
  const queryKey = ["product-dimensions-image", productId];

  const query = useQuery({
    queryKey,
    enabled: enabled && !!productId,
    queryFn: async () => {
      const res = await axios.get(
        `/api/catalog/products/${productId}/specs/dimensions-image`,
      );
      return (res.data.data ?? null) as DimensionsImage | null;
    },
  });

  /** Picks a photo and saves it as the diagram. False when cancelled. */
  const upload = useMutation({
    mutationFn: async (): Promise<boolean> => {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        throw new Error("Allow access to your photos to add the diagram.");
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.9,
      });
      if (result.canceled || !result.assets?.length) return false;

      const asset = result.assets[0];
      const mimeType = (asset.mimeType ?? "image/jpeg").toLowerCase();
      if (!DIAGRAM_TYPES.includes(mimeType)) {
        throw new Error("Use a PNG, JPEG or WebP image for the diagram.");
      }
      const fileName =
        asset.fileName ?? asset.uri.split("/").pop() ?? "dimensions.jpg";

      const res = await axios.post("/api/media/products/presign", {
        count: 1,
        files: [{ fileName, mimeType }],
        storeId: activeStoreId,
        productId,
      });
      const [u] = res.data?.uploads ?? res.data?.data?.uploads ?? [];
      if (!u) throw new Error("Could not start the upload.");

      const put = await FileSystem.uploadAsync(u.uploadUrl, asset.uri, {
        httpMethod: "PUT",
        headers: { "Content-Type": mimeType },
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      });
      if (put.status < 200 || put.status >= 300) {
        throw new Error("The diagram didn't upload. Try again.");
      }

      // The key, not the address: the backend checks it's this
      // company's own upload before using it.
      await axios.put(
        `/api/catalog/products/${productId}/specs/dimensions-image`,
        { key: u.key, mimeType },
      );
      return true;
    },
    onSuccess: (saved) => {
      if (saved) qc.invalidateQueries({ queryKey });
    },
  });

  const remove = useMutation({
    mutationFn: async () => {
      await axios.delete(
        `/api/catalog/products/${productId}/specs/dimensions-image`,
      );
    },
    onSuccess: () => qc.setQueryData(queryKey, null),
  });

  return { ...query, image: query.data ?? null, upload, remove };
}
