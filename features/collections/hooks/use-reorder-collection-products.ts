import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

export function useReorderCollectionProducts() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { session } = useAuthStore();
  const { activeStoreId } = useStoreScope();

  const canReorder = Boolean(
    session?.backendTokens?.accessToken && activeStoreId,
  );

  const mutation = useMutation({
    mutationFn: async (params: {
      categoryId: string;
      items: { productId: string; position: number; pinned?: boolean }[];
    }) => {
      if (!canReorder) throw new Error("Not authenticated");
      const res = await axios.patch(
        `/api/catalog/categories/${params.categoryId}/products/reorder`,
        { items: params.items },
      );
      return res.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({
        queryKey: ["collections", "detail", vars.categoryId],
      });
    },
  });

  return { ...mutation, canReorder };
}
