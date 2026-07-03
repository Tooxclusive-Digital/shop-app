import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { useUploadBlogImage } from "../hooks/use-upload-blog-image";

type Props = {
  postId: string;
  imageUrl?: string | null;
};

export function BlogCoverImage({ postId, imageUrl }: Props) {
  const { upload, remove, uploading, error } = useUploadBlogImage(postId);

  const handleRemove = () => {
    Alert.alert("Remove cover image", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: remove },
    ]);
  };

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>Cover Image</Text>

      {imageUrl ? (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
          <View style={styles.actions}>
            <Pressable
              style={styles.actionBtn}
              onPress={upload}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <>
                  <Ionicons
                    name="camera-outline"
                    size={16}
                    color={Colors.primary}
                  />
                  <Text style={styles.actionBtnText}>Change</Text>
                </>
              )}
            </Pressable>
            <Pressable
              style={[styles.actionBtn, styles.actionBtnDestructive]}
              onPress={handleRemove}
              disabled={uploading}
            >
              <Ionicons name="trash-outline" size={16} color={Colors.error} />
              <Text style={[styles.actionBtnText, { color: Colors.error }]}>
                Remove
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          style={[styles.uploadBox, uploading && styles.uploadBoxDisabled]}
          onPress={upload}
          disabled={uploading}
        >
          {uploading ? (
            <>
              <ActivityIndicator color={Colors.primary} />
              <Text style={styles.uploadHint}>Uploading…</Text>
            </>
          ) : (
            <>
              <View style={styles.uploadIcon}>
                <Ionicons
                  name="image-outline"
                  size={24}
                  color={Colors.primary}
                />
              </View>
              <Text style={styles.uploadTitle}>Add Cover Image</Text>
              <Text style={styles.uploadHint}>
                Tap to choose from your photo library
              </Text>
            </>
          )}
        </Pressable>
      )}

      {error ? (
        <View style={styles.errorBox}>
          <Ionicons
            name="alert-circle-outline"
            size={14}
            color={Colors.error}
          />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 16,
  },
  imageContainer: { gap: 10 },
  image: {
    width: "100%",
    height: 160,
    borderRadius: 12,
    backgroundColor: Colors.muted,
  },
  actions: { flexDirection: "row", gap: 10 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionBtnDestructive: {
    backgroundColor: Colors.errorLight ?? "#fff1f1",
    borderColor: Colors.error,
  },
  actionBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  uploadBox: {
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
    borderRadius: 12,
    paddingVertical: 32,
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.muted,
  },
  uploadBoxDisabled: { opacity: 0.6 },
  uploadIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadTitle: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  uploadHint: { fontSize: 12, color: Colors.placeholder, textAlign: "center" },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error, flex: 1 },
});
