import { View, Text, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { ProfileAvatar } from "./profile-avatar";

type Props = {
  avatarSrc: string | null;
  initials: string;
  fullName: string;
  email: string;
  role: string;
  isEditing: boolean;
  uploadingAvatar: boolean;
  onAvatarPress: () => void;
};

export function ProfileHero({
  avatarSrc,
  initials,
  fullName,
  email,
  role,
  isEditing,
  uploadingAvatar,
  onAvatarPress,
}: Props) {
  return (
    <View style={styles.hero}>
      <ProfileAvatar
        avatarSrc={avatarSrc}
        initials={initials}
        isEditing={isEditing}
        uploading={uploadingAvatar}
        onPress={onAvatarPress}
      />

      {!isEditing ? (
        <>
          <Text style={styles.name}>{fullName}</Text>
          <Text style={styles.email}>{email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{role || "Member"}</Text>
          </View>
        </>
      ) : (
        <Text style={styles.hint}>Tap avatar to change photo</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: "center",
    paddingVertical: 28,
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  name: {
    fontSize: 20,
    fontWeight: "600",
    color: Colors.foreground,
    marginTop: 4,
  },
  email: { fontSize: 13, color: Colors.placeholder },
  roleBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: Colors.muted,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 2,
  },
  roleText: { fontSize: 11, fontWeight: "600", color: Colors.placeholder },
  hint: { fontSize: 12, color: Colors.placeholder, marginTop: 6 },
});
