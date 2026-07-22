import {
  View,
  Text,
  Pressable,
  TextInput,
  FlatList,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useMediaPermissions } from "../hooks/use-media-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { Feather } from "@expo/vector-icons";
import { SkeletonFileGrid } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import DoggieIllustration from "@/assets/illustrations/doggie.svg";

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
  const { permissions } = useAuthPermissions();
  const { canUpload } = useMediaPermissions(permissions);
  const contentWidth = useContentWidth();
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
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Files"
          right={
            canUpload ? (
              <Pressable
                style={styles.headerAddBtn}
                onPress={() => setUploadOpen(true)}
              >
                <Feather name="upload-cloud" size={18} color="#fff" />
              </Pressable>
            ) : undefined
          }
        />

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search files…"
              placeholderTextColor={Colors.placeholder}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <Feather name="x-circle" size={16} color={Colors.placeholder} />
              </Pressable>
            )}
          </View>
        </View>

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
          <EmptyState
            illustration={DoggieIllustration}
            title={search ? "No files found" : "No files yet"}
            description={
              search
                ? "Try a different search term"
                : "Upload your first file using the button above"
            }
            primaryAction={
              !search && canUpload
                ? { label: "Upload file", onPress: () => setUploadOpen(true) }
                : undefined
            }
          />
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
        </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  headerAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchRow: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  statsBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  statsText: { fontSize: 12, color: Colors.placeholder },
  grid: { padding: 4 },
  padCell: { flex: 1, margin: 2, aspectRatio: 1 },
});
