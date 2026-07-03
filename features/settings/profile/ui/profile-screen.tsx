import { View, Text, ScrollView, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useEffect } from "react";
import { Colors } from "@/shared/constants/colors";
import { ScreenHeader } from "@/shared/ui/screen-header";
import {
  useGetProfile,
  useUpdateProfile,
  usePickAvatar,
} from "../hooks/use-profile";
import { ProfileHero } from "./profile-hero";
import { ProfileInfoList } from "./profile-info-list";
import { ProfileEditForm } from "./profile-edit-form";
import { ProfileHeaderActions } from "./profile-header-actions";
import { ProfileSkeleton } from "./profile-skeleton";
import { useAuthStore } from "@/shared/store/auth-store";

function getInitials(firstName?: string, lastName?: string, email?: string) {
  if (firstName && lastName)
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  if (firstName) return firstName[0].toUpperCase();
  if (email) return email[0].toUpperCase();
  return "?";
}

export function ProfileScreen() {
  const { data: profile, isLoading } = useGetProfile();
  const updateMutation = useUpdateProfile();
  const { base64, pick, clear } = usePickAvatar();

  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName ?? "");
      setLastName(profile.lastName ?? "");
    }
  }, [profile]);

  const handleAvatarPress = async () => {
    if (!isEditing) return;
    setPickingAvatar(true);
    try {
      await pick();
    } catch (e: any) {
      Alert.alert("Error", e?.message ?? "Could not pick photo");
    } finally {
      setPickingAvatar(false);
    }
  };

  const handleSave = async () => {
    if (!firstName.trim()) {
      setError("First name is required");
      return;
    }
    if (!lastName.trim()) {
      setError("Last name is required");
      return;
    }
    setError(null);
    try {
      await updateMutation.mutateAsync({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        ...(base64 ? { avatar: base64 } : {}),
      });
      clear();
      setIsEditing(false);
    } catch (e: any) {
      setError(
        e?.response?.data?.message ?? e?.message ?? "Failed to update profile",
      );
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFirstName(profile?.firstName ?? "");
    setLastName(profile?.lastName ?? "");
    setError(null);
    clear();
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Profile" />
        <ProfileSkeleton />
      </SafeAreaView>
    );
  }

  const fullName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") || "—";
  const initials = getInitials(
    profile?.firstName,
    profile?.lastName,
    profile?.email,
  );
  const avatarSrc = base64 ?? profile?.avatar ?? null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader
        title="Profile"
        right={
          isEditing ? (
            <ProfileHeaderActions
              isEditing
              onSave={handleSave}
              onCancel={handleCancel}
              saving={updateMutation.isPending}
            />
          ) : (
            <ProfileHeaderActions
              isEditing={false}
              onEdit={() => setIsEditing(true)}
            />
          )
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ProfileHero
          avatarSrc={avatarSrc}
          initials={initials}
          fullName={fullName}
          email={profile?.email ?? "—"}
          role={profile?.role ?? "Member"}
          isEditing={isEditing}
          uploadingAvatar={pickingAvatar}
          onAvatarPress={handleAvatarPress}
        />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Personal Information</Text>
          {isEditing ? (
            <ProfileEditForm
              firstName={firstName}
              lastName={lastName}
              email={profile?.email ?? ""}
              error={error}
              onFirstNameChange={(v) => {
                setFirstName(v);
                setError(null);
              }}
              onLastNameChange={(v) => {
                setLastName(v);
                setError(null);
              }}
            />
          ) : (
            <ProfileInfoList
              fullName={fullName}
              email={profile?.email ?? "—"}
              role={profile?.role ?? "Member"}
              lastLogin={profile?.lastLogin}
            />
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 16,
  },
  cardTitle: { fontSize: 14, fontWeight: "700", color: Colors.foreground },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.error,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.error,
  },
});
