import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useState, useMemo } from "react";
import { Colors } from "@/shared/constants/colors";
import {
  useGetMediaFiles,
  useDeleteMediaFile,
  useUploadMediaFile,
} from "../hooks/use-media";
import { FileGridItem } from "./file-grid-item";
import { FileDetailSheet } from "./file-detail-sheet";
import { UploadSheet } from "./upload-sheet";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type { MediaFile } from "../types/media.type";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { SkeletonFileGrid } from "@/shared/ui/skeleton";

const NUM_COLUMNS = 3;

function formatBytes(bytes?: number | null) {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(k)),
    sizes.length - 1,
  );
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${sizes[i]}`;
}

export function FilesScreen() {
  const { activeStoreId } = useStoreScope();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<MediaFile | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  const params = useMemo(
    () => ({ storeId: activeStoreId ?? undefined, limit: 200 }),
    [activeStoreId],
  );

  const {
    data: files = [],
    isLoading,
    refetch,
    isRefetching,
  } = useGetMediaFiles(params);
  const deleteMutation = useDeleteMediaFile();
  const uploadMutation = useUploadMediaFile();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return files;
    return files.filter((f) => f.fileName.toLowerCase().includes(q));
  }, [files, search]);

  const gridData = useMemo(() => {
    const remainder = filtered.length % NUM_COLUMNS;
    if (remainder === 0) return filtered;
    const pads = NUM_COLUMNS - remainder;
    return [
      ...filtered,
      ...Array.from({ length: pads }, (_, i) => ({ id: `__pad_${i}` }) as any),
    ];
  }, [filtered]);

  const totalSize = useMemo(
    () => files.reduce((acc, f) => acc + (f.size ?? 0), 0),
    [files],
  );

  const handleUpload = async (file: {
    uri: string;
    name: string;
    type: string;
  }) => {
    if (!activeStoreId) return;
    await uploadMutation.mutateAsync({
      storeId: activeStoreId,
      file,
      fileName: file.name,
      mimeType: file.type,
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <ScreenHeader
          title="Files"
          actionIcon="cloud-upload-outline"
          onAction={() => setUploadOpen(true)}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search files…"
        />

        {!isLoading && files.length > 0 && (
          <View style={styles.statsBar}>
            <Text style={styles.statsText}>
              {filtered.length} file{filtered.length !== 1 ? "s" : ""}
              {search ? ` matching "${search}"` : ""}
            </Text>
            <Text style={styles.statsText}>{formatBytes(totalSize)} total</Text>
          </View>
        )}

        {isLoading ? (
          <SkeletonFileGrid columns={3} rows={5} />
        ) : filtered.length === 0 ? (
          <View style={styles.centered}>
            <Ionicons
              name="folder-open-outline"
              size={48}
              color={Colors.placeholder}
            />
            <Text style={styles.emptyTitle}>
              {search ? "No files found" : "No files yet"}
            </Text>
            <Text style={styles.emptySubtitle}>
              {search
                ? "Try a different search term"
                : "Upload your first file using the button above"}
            </Text>
            {!search && (
              <Pressable
                style={({ pressed }) => [
                  styles.uploadPromptBtn,
                  pressed && { opacity: 0.75 },
                ]}
                onPress={() => setUploadOpen(true)}
              >
                <Ionicons name="cloud-upload-outline" size={16} color="#fff" />
                <Text style={styles.uploadPromptText}>Upload file</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <FlatList
            data={gridData}
            keyExtractor={(item) => item.id}
            numColumns={NUM_COLUMNS}
            contentContainerStyle={styles.grid}
            renderItem={({ item }) => {
              if ((item.id as string).startsWith("__pad_")) {
                return <View style={styles.padCell} />;
              }
              return <FileGridItem item={item} onPress={setSelected} />;
            }}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={refetch}
                tintColor={Colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
          />
        )}

        <FileDetailSheet
          file={selected}
          onClose={() => setSelected(null)}
          onDelete={(id) => deleteMutation.mutate(id)}
          deleting={deleteMutation.isPending}
        />

        <UploadSheet
          visible={uploadOpen}
          onClose={() => setUploadOpen(false)}
          onUpload={handleUpload}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.card },
  container: { flex: 1, backgroundColor: Colors.card },
  statsBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    backgroundColor: Colors.card,
  },
  statsText: { fontSize: 12, color: Colors.placeholder },
  grid: { padding: 4 },
  padCell: { flex: 1, margin: 2, aspectRatio: 1 },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
    lineHeight: 19,
  },
  uploadPromptBtn: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  uploadPromptText: { fontSize: 14, fontWeight: "600", color: "#fff" },
});
