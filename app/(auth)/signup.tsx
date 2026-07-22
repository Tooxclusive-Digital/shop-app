import { StyleSheet } from "react-native";
import RegisterForm from "@/features/auth/signup/ui/register-form";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";

export default function SignupPage() {
  return (
    <SafeAreaView style={styles.container}>
      <HeaderWash />
      <RegisterForm />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
