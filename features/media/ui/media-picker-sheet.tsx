// features/media/ui/media-picker-sheet.tsx
import { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  FlatList,
  Image,
  ActivityIndicator,
  useWindowDimensions,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useGetMediaFiles } from "../hooks/use-media";
import type { MediaFile } from "../types/media.type";

const PAGE_SIZE = 60;

type Props = {
  open: boolean;
  onClose: () => void;
  /** Called with the picked file(s); the sheet closes itself after. */
  onSelect: (items: MediaFile[]) => void;
  multiple?: boolean;
  title?: string;
};

/**
 * The app-wide "give me an image" sheet: browse the company's media library
 * (which aggregates uploads AND product images), or add a fresh one from
 * the phone — uploads land in the library so they're reusable everywhere.
 * No delete here by design; deletion lives on the Files screen only.
 */
export function MediaPickerSheet({
  open,
  onClose,
  onSelect,
  multiple = false,
  title = "Choose image",
}: Props) {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { width } = useWindowDimensions();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounceValue(search, 350);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [uploading, setUploading] = useState(false);

  const { data, isLoading, refetch } = useGetMediaFiles({
    storeId: activeStoreId ?? undefined,
    search: debouncedSearch || undefined,
    limit,
  });

  const items = useMemo(
    () => (data ?? []).filter((f) => f.mimeType?.startsWith("image/")),
    [data],
  );

  const reset = () => {
    setSelected(new Set());
    setSearch("");
    setLimit(PAGE_SIZE);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (!multiple) next.clear();
        next.add(id);
      }
      return next;
    });
  };

  const confirm = () => {
    const picked = items.filter((f) => selected.has(f.id));
    if (!picked.length) return;
    reset();
    onSelect(picked);
    onClose();
  };

  /** "From phone": pick → presign → S3 → finalize → auto-select. */
  const uploadFromPhone = async () => {
    if (!activeStoreId) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.85,
    });
    const asset = result.assets?.[0];
    if (result.canceled || !asset) return;

    setUploading(true);
    try {
      const fileName = asset.fileName ?? `upload-${Date.now()}.jpg`;
      const mimeType = asset.mimeType ?? "image/jpeg";

      const presignRes = await axios.post("/api/media/presign", {
        storeId: activeStoreId,
        folder: "files",
        files: [{ fileName, mimeType }],
      });
      const u = (presignRes.data?.uploads ?? presignRes.data?.data?.uploads)?.[0];
      if (!u?.uploadUrl) throw new Error("Invalid presign response");

      const put = await FileSystem.uploadAsync(u.uploadUrl, asset.uri, {
        httpMethod: "PUT",
        headers: { "Content-Type": mimeType },
      });
      if (put.status < 200 || put.status >= 300) {
        throw new Error(`Upload failed (${put.status})`);
      }

      const finalizeRes = await axios.post("/api/media/finalize", {
        key: u.key,
        url: u.url,
        fileName,
        mimeType,
        storeId: activeStoreId,
        folder: "files",
        tag: "media-library",
      });
      const created = finalizeRes.data?.data ?? finalizeRes.data;

      await refetch();
      if (created?.id) {
        setSelected((prev) => {
          const next = multiple ? new Set(prev) : new Set<string>();
          next.add(created.id);
          return next;
        });
      }
    } catch (e: any) {
      Alert.alert(
        "Upload failed",
        e?.response?.data?.error?.message ?? e?.message ?? "Try again.",
      );
    } finally {
      setUploading(false);
    }
  };

  // 3 columns inside the sheet (sheet is 560pt on tablets, full width on phones)
  const sheetWidth = Math.min(width, 560);
  const tile = Math.floor((sheetWidth - 16 * 2 - 8 * 2) / 3);

  return (
    <SheetModal
      visible={open}
      onClose={handleClose}
      padded={false}
      sheetStyle={{ maxHeight: "88%", minHeight: "70%" }}
      keyboardAvoiding
    >
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Pressable
          style={styles.phoneBtn}
          onPress={uploadFromPhone}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator size="small" color={Colors.primary} />
          ) : (
            <>
              <Feather name="upload" size={14} color={Colors.primary} />
              <Text style={styles.phoneBtnText}>From phone</Text>
            </>
          )}
        </Pressable>
        <Pressable onPress={handleClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color={Colors.placeholder} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search images…"
            placeholderTextColor={Colors.placeholder}
            value={search}
            onChangeText={(v) => {
              setSearch(v);
              setLimit(PAGE_SIZE);
            }}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {isLoading && (
            <ActivityIndicator size="small" color={Colors.primary} />
          )}
        </View>
      </View>

      <FlatList
        data={items}
        keyExtractor={(f) => `${f.source ?? "media"}-${f.id}`}
        numColumns={3}
        style={styles.grid}
        columnWrapperStyle={{ gap: 8 }}
        contentContainerStyle={{ gap: 8, paddingBottom: 12 }}
        renderItem={({ item }) => {
          const isSelected = selected.has(item.id);
          return (
            <Pressable
              style={[
                styles.tile,
                { width: tile, height: tile },
                isSelected && styles.tileSelected,
              ]}
              onPress={() => toggle(item.id)}
            >
              <Image
                source={{ uri: item.url }}
                style={styles.tileImage}
                resizeMode="cover"
              />
              {isSelected && (
                <View style={styles.check}>
                  <Feather name="check" size={12} color="#fff" />
                </View>
              )}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.empty}>
              <Feather name="image" size={28} color={Colors.border} />
              <Text style={styles.emptyText}>
                {search.trim() ? "No images match" : "No images yet"}
              </Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          items.length >= limit ? (
            <Pressable
              style={styles.loadMore}
              disabled={isLoading}
              onPress={() => setLimit((l) => l + PAGE_SIZE)}
            >
              <Text style={styles.loadMoreText}>
                {isLoading ? "Loading…" : "Load more"}
              </Text>
            </Pressable>
          ) : null
        }
      />

      <View style={styles.footer}>
        <Pressable
          style={[styles.selectBtn, selected.size === 0 && { opacity: 0.5 }]}
          disabled={selected.size === 0}
          onPress={confirm}
        >
          <Text style={styles.selectBtnText}>
            {selected.size === 0
              ? "Select an image"
              : multiple
                ? `Use ${selected.size} image${selected.size > 1 ? "s" : ""}`
                : "Use this image"}
          </Text>
        </Pressable>
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { flex: 1, fontSize: 17, fontWeight: "600", color: Colors.foreground },
  phoneBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  phoneBtnText: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 10 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  grid: { paddingHorizontal: 16 },
  tile: {
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: Colors.muted,
    borderWidth: 2,
    borderColor: "transparent",
  },
  tileSelected: { borderColor: Colors.primary },
  tileImage: { width: "100%", height: "100%" },
  check: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: { alignItems: "center", gap: 8, paddingVertical: 40 },
  emptyText: { fontSize: 13, color: Colors.placeholder },
  loadMore: {
    alignSelf: "center",
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: 8,
  },
  loadMoreText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  footer: {
    padding: 16,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  selectBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  selectBtnText: { fontSize: 15, fontWeight: "600", color: "#fff" },
});
