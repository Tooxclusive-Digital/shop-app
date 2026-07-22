import { StyleSheet, TouchableOpacity, Text } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import LoginForm from "@/features/auth/login/ui/login-form";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";

export default function LoginPage() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <HeaderWash />

      {router.canGoBack() && (
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={8}
          activeOpacity={0.7}
        >
          <Feather
            name="chevron-left"
            size={20}
            color={Colors.foregroundMuted}
          />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      )}
      <LoginForm />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backText: {
    fontSize: 15,
    color: Colors.foregroundMuted,
  },
});
