import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { useAuthStore } from "@/shared/store/auth-store";
import { useGetProfile } from "../hooks/use-profile";
import { useDeleteAccount } from "../hooks/use-delete-account";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { unregisterPushToken } from "@/shared/hooks/use-push-notifications";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

export function DeleteAccountScreen() {
  const contentWidth = useContentWidth();
  const { data: profile } = useGetProfile();
  const { signOut } = useAuthStore();
  const axios = useAxiosAuth();
  const deleteAccount = useDeleteAccount();

  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isOwner = profile?.role === "owner";

  const handleDelete = () => {
    if (!password) {
      setError("Enter your password to continue");
      return;
    }

    Alert.alert(
      "Delete account",
      "This can't be undone. Are you sure you want to permanently delete your account?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setError(null);
            try {
              // Must happen while the token still authenticates — the
              // row also cascades on delete, but this covers the
              // window before that lands.
              await unregisterPushToken(axios);
              await deleteAccount.mutateAsync(password);
              await signOut();
              if (router.canDismiss()) router.dismissAll();
              router.replace("/(auth)/welcome");
            } catch (e: any) {
              setError(
                getApiErrorMessage(e) ??
                  "Could not delete your account — please try again.",
              );
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Delete Account" />

        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.warningCard}>
            <Feather name="alert-triangle" size={20} color={Colors.error} />
            <Text style={styles.warningTitle}>
              This action is permanent
            </Text>
            <Text style={styles.warningBody}>
              {isOwner
                ? "Deleting your account as the owner will permanently delete your company and all its data — orders, customers, products, and everything else — as long as you're the only remaining team member. If teammates still have access, remove them or transfer ownership first."
                : "Your account will be permanently deleted and you'll be signed out immediately. This does not affect your company or teammates."}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Confirm your password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                setError(null);
              }}
              placeholder="Password"
              placeholderTextColor={Colors.placeholder}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.deleteBtn,
              pressed && styles.deleteBtnPressed,
              deleteAccount.isPending && styles.deleteBtnDisabled,
            ]}
            disabled={deleteAccount.isPending}
            onPress={handleDelete}
          >
            {deleteAccount.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Feather name="trash-2" size={18} color="#fff" />
                <Text style={styles.deleteBtnText}>Delete My Account</Text>
              </>
            )}
          </Pressable>

          <View style={{ height: 40 }} />
        </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16 },
  warningCard: {
    backgroundColor: Colors.errorLight,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.error,
    padding: 16,
    gap: 8,
  },
  warningTitle: { fontSize: 14, fontWeight: "600", color: Colors.error },
  warningBody: { fontSize: 13, color: Colors.error, lineHeight: 19 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 8,
  },
  label: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: Colors.foreground,
  },
  errorText: { fontSize: 12, color: Colors.error },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    paddingVertical: 14,
    backgroundColor: Colors.error,
  },
  deleteBtnPressed: { opacity: 0.85 },
  deleteBtnDisabled: { opacity: 0.6 },
  deleteBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
});
