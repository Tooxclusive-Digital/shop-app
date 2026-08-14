import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useUploadCollectionImage } from "../hooks/use-upload-collection-image";
import { MediaPickerSheet } from "@/features/media/ui/media-picker-sheet";
import { useState } from "react";
import { Colors } from "@/shared/constants/colors";
import { TopCropImage } from "@/shared/ui/top-crop-image";

type Props = {
  collectionId: string;
  imageUrl?: string | null;
};

export function CollectionImageUpload({ collectionId, imageUrl }: Props) {
  const { upload, remove, setFromLibrary, uploading, error } =
    useUploadCollectionImage(collectionId);
  const [libraryOpen, setLibraryOpen] = useState(false);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.sectionLabel}>Image</Text>

      {imageUrl ? (
        <View style={styles.imageContainer}>
          <TopCropImage
            source={{ uri: imageUrl }}
            height={160}
            borderRadius={12}
          />
          <View style={styles.imageActions}>
            <Pressable
              style={styles.imageBtn}
              onPress={() => setLibraryOpen(true)}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <>
                  <Feather
                    name="camera"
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
              <Feather name="trash-2" size={16} color={Colors.error} />
              <Text style={[styles.imageBtnText, { color: Colors.error }]}>
                Remove
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          style={[styles.uploadBox, uploading && styles.uploadBoxDisabled]}
          onPress={() => setLibraryOpen(true)}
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
                <Feather
                  name="camera"
                  size={24}
                  color={Colors.primary}
                />
              </View>
              <Text style={styles.uploadTitle}>Add Image</Text>
              <Text style={styles.uploadHint}>
                Choose from your media library or phone
              </Text>
            </>
          )}
        </Pressable>
      )}

      <MediaPickerSheet
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={(items) => items[0] && setFromLibrary(items[0])}
        title="Collection image"
      />

      {error && (
        <View style={styles.errorBox}>
          <Feather
            name="alert-circle"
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
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 20,
  },
  imageContainer: { gap: 10 },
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
