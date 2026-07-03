import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type Props = {
  avatarSrc: string | null;
  initials: string;
  isEditing: boolean;
  uploading: boolean;
  onPress: () => void;
};

export function ProfileAvatar({
  avatarSrc,
  initials,
  isEditing,
  uploading,
  onPress,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!isEditing || uploading}
      style={styles.wrapper}
    >
      {avatarSrc ? (
        <Image source={{ uri: avatarSrc }} style={styles.avatar} />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.initials}>{initials}</Text>
        </View>
      )}

      {isEditing && (
        <View style={styles.overlay}>
          {uploading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="camera" size={18} color="#fff" />
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: "relative" },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.muted,
  },
  placeholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.border,
  },
  initials: { fontSize: 32, fontWeight: "700", color: Colors.primary },
  overlay: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.card,
  },
});
