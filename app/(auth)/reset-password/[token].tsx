import { StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import ResetPasswordForm from "@/features/auth/reset-password/ui/reset-password-form";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { EmptyState } from "@/shared/ui/empty-state";

export default function ResetPasswordPage() {
  // Typed as a guaranteed string by useLocalSearchParams, but a malformed
  // or truncated deep link can reach this screen with no token segment —
  // show a clear "invalid link" state up front instead of letting the
  // form submit with token: undefined and surface a confusing API error.
  const { token } = useLocalSearchParams<{ token?: string }>();

  return (
    <SafeAreaView style={styles.container}>
      <HeaderWash />
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <EmptyState
          icon="alert-triangle"
          title="Invalid reset link"
          description="This password reset link is missing or invalid. Request a new one to continue."
          primaryAction={{ label: "Back to sign in", href: "/(auth)/welcome" }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
