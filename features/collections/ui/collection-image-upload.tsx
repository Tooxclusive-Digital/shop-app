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
import { useUploadCollectionImage } from "../hooks/use-upload-collection-image";
import { Colors } from "@/shared/constants/colors";

type Props = {
  collectionId: string;
  imageUrl?: string | null;
};

export function CollectionImageUpload({ collectionId, imageUrl }: Props) {
  const { upload, remove, uploading, error } =
    useUploadCollectionImage(collectionId);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.sectionLabel}>Image</Text>

      {imageUrl ? (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
          <View style={styles.imageActions}>
            <Pressable
              style={styles.imageBtn}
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
                  <Text style={styles.imageBtnText}>Change</Text>
                </>
              )}
            </Pressable>

            <Pressable
              style={[styles.imageBtn, styles.imageBtnDestructive]}
              onPress={() => {
                Alert.alert(
                  "Remove Image",
                  "Are you sure you want to remove this image?",
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Remove",
                      style: "destructive",
                      onPress: remove,
                    },
                  ],
                );
              }}
              disabled={uploading}
            >
              <Ionicons name="trash-outline" size={16} color={Colors.error} />
              <Text style={[styles.imageBtnText, { color: Colors.error }]}>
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
            <View style={styles.uploadingBox}>
              <ActivityIndicator color={Colors.primary} />
              <Text style={styles.uploadingText}>Uploading...</Text>
            </View>
          ) : (
            <>
              <View style={styles.uploadIcon}>
                <Ionicons
                  name="camera-outline"
                  size={24}
                  color={Colors.primary}
                />
              </View>
              <Text style={styles.uploadTitle}>Add Image</Text>
              <Text style={styles.uploadHint}>
                Tap to choose from your photo library
              </Text>
            </>
          )}
        </Pressable>
      )}

      {error && (
        <View style={styles.errorBox}>
          <Ionicons
            name="alert-circle-outline"
            size={14}
            color={Colors.error}
          />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 20,
  },
  imageContainer: { gap: 10 },
  image: {
    width: "100%",
    height: 160,
    borderRadius: 12,
    backgroundColor: Colors.muted,
  },
  imageActions: { flexDirection: "row", gap: 10 },
  imageBtn: {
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
  imageBtnDestructive: {
    backgroundColor: Colors.errorLight,
    borderColor: Colors.error,
  },
  imageBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primary,
  },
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
  uploadBoxDisabled: {
    opacity: 0.6,
  },
  uploadingBox: {
    alignItems: "center",
    gap: 8,
  },
  uploadingText: {
    fontSize: 13,
    color: Colors.placeholder,
  },
  uploadIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  uploadHint: {
    fontSize: 12,
    color: Colors.placeholder,
    textAlign: "center",
    paddingHorizontal: 16,
  },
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
  errorText: {
    fontSize: 13,
    color: Colors.error,
    flex: 1,
  },
});
