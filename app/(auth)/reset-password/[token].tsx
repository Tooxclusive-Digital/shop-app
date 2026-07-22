import { StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import ResetPasswordForm from "@/features/auth/reset-password/ui/reset-password-form";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";

export default function ResetPasswordPage() {
  const { token } = useLocalSearchParams<{ token: string }>();

  return (
    <SafeAreaView style={styles.container}>
      <HeaderWash />
      <ResetPasswordForm token={token} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
