import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Image,
  Alert,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { MediaFile } from "../types/media.type";

function isImage(mimeType: string) {
  return mimeType.startsWith("image/");
}

function formatBytes(bytes?: number | null) {
  if (!bytes || bytes <= 0) return "—";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(k)),
    sizes.length - 1,
  );
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${sizes[i]}`;
}

function fmtDate(raw: string | Date | undefined) {
  if (!raw) return "—";
  return new Date(raw).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

type Props = {
  file: MediaFile | null;
  onClose: () => void;
  onDelete: (id: string) => void;
  deleting: boolean;
};

export function FileDetailSheet({ file, onClose, onDelete, deleting }: Props) {
  if (!file) return null;

  const img = isImage(file.mimeType);
  const shortType = file.mimeType.split("/")[1] || file.mimeType;

  const handleCopy = async () => {
    if (!file.url) return;
    await Clipboard.setStringAsync(file.url);
    Alert.alert("Copied", "File URL copied to clipboard.");
  };

  const handleDelete = () => {
    Alert.alert("Delete file", "This cannot be undone. Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          onDelete(file.id);
          onClose();
        },
      },
    ]);
  };

  const rows: [string, string][] = [
    ["File name", file.fileName],
    ["Type", file.mimeType],
    ["Format", shortType.toUpperCase()],
    ["Size", formatBytes(file.size)],
    ["Uploaded", fmtDate(file.createdAt)],
    ...(file.width && file.height
      ? [["Dimensions", `${file.width} × ${file.height}`] as [string, string]]
      : []),
  ];

  return (
    <Modal
      visible={Boolean(file)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />

        <View style={styles.header}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {file.fileName}
          </Text>
          <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={20} color={Colors.foreground} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {img && file.url ? (
            <Image
              source={{ uri: file.url }}
              style={styles.preview}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.previewPlaceholder}>
              <Ionicons
                name="document-outline"
                size={48}
                color={Colors.placeholder}
              />
              <Text style={styles.previewExt}>{shortType.toUpperCase()}</Text>
            </View>
          )}

          <View style={styles.metaCard}>
            {rows.map(([label, value], i) => (
              <View key={label}>
                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>{label}</Text>
                  <Text style={styles.metaValue} numberOfLines={1}>
                    {value}
                  </Text>
                </View>
                {i < rows.length - 1 && <View style={styles.metaDivider} />}
              </View>
            ))}
          </View>

          {file.url ? (
            <View style={styles.urlCard}>
              <Text style={styles.urlText} numberOfLines={2}>
                {file.url}
              </Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              style={({ pressed }) => [
                styles.actionBtn,
                pressed && styles.actionBtnPressed,
              ]}
              onPress={handleCopy}
            >
              <Ionicons name="copy-outline" size={18} color={Colors.primary} />
              <Text style={styles.actionBtnText}>Copy URL</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.actionBtn,
                styles.actionBtnDestructive,
                pressed && styles.actionBtnPressed,
              ]}
              onPress={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <ActivityIndicator size="small" color={Colors.error} />
              ) : (
                <Ionicons name="trash-outline" size={18} color={Colors.error} />
              )}
              <Text
                style={[styles.actionBtnText, styles.actionBtnTextDestructive]}
              >
                Delete file
              </Text>
            </Pressable>
          </View>

          <View style={{ height: 24 }} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.black40,
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "88%",
    paddingBottom: 34,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
  },
  closeBtn: { padding: 4 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  preview: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    backgroundColor: Colors.muted,
  },
  previewPlaceholder: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  previewExt: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.placeholder,
  },
  metaCard: {
    backgroundColor: Colors.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 12,
  },
  metaLabel: {
    fontSize: 13,
    color: Colors.placeholder,
    width: 90,
  },
  metaValue: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "right",
  },
  metaDivider: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginLeft: 14,
  },
  urlCard: {
    backgroundColor: Colors.muted,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
  },
  urlText: {
    fontSize: 11,
    color: Colors.placeholder,
    lineHeight: 16,
  },
  actions: { gap: 10, marginTop: 4 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  actionBtnDestructive: {
    backgroundColor: Colors.errorLight ?? "#fff1f1",
    borderColor: Colors.error,
  },
  actionBtnPressed: { opacity: 0.7 },
  actionBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.primary,
  },
  actionBtnTextDestructive: { color: Colors.error },
});
