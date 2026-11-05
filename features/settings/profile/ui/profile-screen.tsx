import { NotificationPreferencesCard } from "@/features/notifications/ui/notification-preferences-card";
import { View, Text, StyleSheet, Alert, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useEffect } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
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
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { unregisterPushToken } from "@/shared/hooks/use-push-notifications";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

function getInitials(firstName?: string, lastName?: string, email?: string) {
  if (firstName && lastName)
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  if (firstName) return firstName[0].toUpperCase();
  if (email) return email[0].toUpperCase();
  return "?";
}

export function ProfileScreen() {
  const contentWidth = useContentWidth();
  const { data: profile, isLoading } = useGetProfile();
  const updateMutation = useUpdateProfile();
  const { base64, pick, clear } = usePickAvatar();
  const { signOut } = useAuthStore();
  const axios = useAxiosAuth();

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
      Alert.alert("Error", getApiErrorMessage(e) ?? "Could not pick photo");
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
        getApiErrorMessage(e) ?? "Could not update profile — please try again.",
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

  const handleSignOut = () => {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          // Before the token is cleared — otherwise this device keeps
          // receiving the signed-out user's notifications.
          await unregisterPushToken(axios);
          await signOut();
          // Clear the whole stack, not just swap the current screen —
          // otherwise (tabs) (and any other authenticated screens visited
          // this session) stay cached underneath and can resurface on the
          // next sign-in/register instead of the intended destination.
          if (router.canDismiss()) router.dismissAll();
          router.replace("/(auth)/welcome");
        },
      },
    ]);
  };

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
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader
        title="Profile"
        right={
          isLoading ? undefined : isEditing ? (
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


      {isLoading ? (
        <ProfileSkeleton />
      ) : (
        <KeyboardAwareScrollView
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

          {/* Email and push per category (admin #105). */}
          {!isEditing && <NotificationPreferencesCard />}
          {!isEditing && (
            <Pressable
              style={({ pressed }) => [
                styles.signOutBtn,
                pressed && styles.signOutBtnPressed,
              ]}
              onPress={handleSignOut}
            >
              <Feather name="log-out" size={18} color={Colors.error} />
              <Text style={styles.signOutText}>Log Out</Text>
            </Pressable>
          )}

          <View style={{ height: 40 }} />
        </KeyboardAwareScrollView>
      )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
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
  cardTitle: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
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
  signOutBtnPressed: { backgroundColor: Colors.errorLight },
  signOutText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.error,
  },
});
