import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Image,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type PickedFile = {
  uri: string;
  name: string;
  type: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  onUpload: (file: PickedFile) => Promise<void>;
};

export function UploadSheet({ visible, onClose, onUpload }: Props) {
  const [picked, setPicked] = useState<PickedFile | null>(null);
  const [uploading, setUploading] = useState(false);

  const reset = () => {
    setPicked(null);
    setUploading(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 1,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const name = asset.uri.split("/").pop() ?? `image-${Date.now()}.jpg`;
    setPicked({ uri: asset.uri, name, type: asset.mimeType ?? "image/jpeg" });
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    setPicked({
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType ?? "application/octet-stream",
    });
  };

  const handleUpload = async () => {
    if (!picked) return;
    setUploading(true);
    try {
      await onUpload(picked);
      handleClose();
    } catch (e: any) {
      Alert.alert("Upload failed", e?.message ?? "Something went wrong.");
      setUploading(false);
    }
  };

  const isImg = picked?.type.startsWith("image/");

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <Pressable style={styles.backdrop} onPress={handleClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />

        <View style={styles.header}>
          <Text style={styles.title}>Upload file</Text>
          <Pressable onPress={handleClose} hitSlop={8}>
            <Ionicons name="close" size={20} color={Colors.foreground} />
          </Pressable>
        </View>

        <View style={styles.body}>
          {picked ? (
            <View style={styles.preview}>
              {isImg ? (
                <Image
                  source={{ uri: picked.uri }}
                  style={styles.previewImage}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.docPreview}>
                  <Ionicons
                    name="document-outline"
                    size={48}
                    color={Colors.placeholder}
                  />
                </View>
              )}
              <Text style={styles.fileName} numberOfLines={2}>
                {picked.name}
              </Text>
              <Text style={styles.fileType}>{picked.type}</Text>
              <Pressable
                style={styles.changeBtn}
                onPress={() => setPicked(null)}
              >
                <Text style={styles.changeBtnText}>Choose different file</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.pickOptions}>
              <Pressable
                style={({ pressed }) => [
                  styles.pickCard,
                  pressed && styles.pickCardPressed,
                ]}
                onPress={pickImage}
              >
                <View style={styles.pickIcon}>
                  <Ionicons
                    name="image-outline"
                    size={28}
                    color={Colors.primary}
                  />
                </View>
                <Text style={styles.pickLabel}>Photo / Image</Text>
                <Text style={styles.pickSub}>PNG, JPG, GIF, WebP</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.pickCard,
                  pressed && styles.pickCardPressed,
                ]}
                onPress={pickDocument}
              >
                <View style={styles.pickIcon}>
                  <Ionicons
                    name="document-attach-outline"
                    size={28}
                    color={Colors.primary}
                  />
                </View>
                <Text style={styles.pickLabel}>Document</Text>
                <Text style={styles.pickSub}>PDF, CSV, DOCX, and more</Text>
              </Pressable>
            </View>
          )}
        </View>

        {picked && (
          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.uploadBtn,
                uploading && styles.uploadBtnDisabled,
                pressed && !uploading && styles.uploadBtnPressed,
              ]}
              onPress={handleUpload}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="cloud-upload-outline" size={18} color="#fff" />
              )}
              <Text style={styles.uploadBtnText}>
                {uploading ? "Uploading…" : "Upload"}
              </Text>
            </Pressable>
          </View>
        )}

        <View style={{ height: 34 }} />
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
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
  },
  body: { padding: 16 },
  pickOptions: { flexDirection: "row", gap: 12 },
  pickCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    alignItems: "center",
    padding: 20,
    gap: 8,
  },
  pickCardPressed: { backgroundColor: Colors.muted },
  pickIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  pickLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
  },
  pickSub: {
    fontSize: 11,
    color: Colors.placeholder,
    textAlign: "center",
    lineHeight: 15,
  },
  preview: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
  },
  previewImage: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    backgroundColor: Colors.muted,
  },
  docPreview: {
    width: "100%",
    height: 120,
    borderRadius: 12,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  fileName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
  },
  fileType: { fontSize: 12, color: Colors.placeholder },
  changeBtn: { marginTop: 4 },
  changeBtnText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "500",
  },
  footer: { paddingHorizontal: 16, paddingTop: 4 },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 14,
  },
  uploadBtnDisabled: { opacity: 0.6 },
  uploadBtnPressed: { opacity: 0.85 },
  uploadBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
  },
});
