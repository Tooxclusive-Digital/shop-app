// features/auth/ui/biometric-screen.tsx
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useEffect } from "react";
import { Feather } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";
import { Colors } from "@/shared/constants/colors";
import { useBiometricAuth } from "@/shared/hooks/use-biometric-auth";
import { HeaderWash } from "@/shared/ui/header-wash";

export function BiometricScreen() {
  const { authenticate, isAvailable, signOut, session } = useBiometricAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [biometricType, setBiometricType] = useState<
    "face" | "fingerprint" | null
  >(null);

  useEffect(() => {
    // Detect what biometric type is available
    LocalAuthentication.supportedAuthenticationTypesAsync().then((types) => {
      if (
        types.includes(
          LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION,
        )
      ) {
        setBiometricType("face");
      } else if (
        types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
      ) {
        setBiometricType("fingerprint");
      }
    });

    // Check availability before auto-prompting — prompting when there's no
    // hardware/enrollment would just fail every time, and the old flow
    // silently signed the user out (destroying a still-valid session) with
    // no explanation of why. Only auto-prompt when it can actually work.
    isAvailable().then((available) => {
      if (available) {
        handleAuthenticate();
      } else {
        setUnavailable(true);
      }
    });
  }, []);

  const handleAuthenticate = async () => {
    setLoading(true);
    setError(null);
    const result = await authenticate();

    if (result === "success") {
      // useAuthStore status is now "authenticated"
      // app router will redirect automatically
    } else if (result === "unavailable") {
      setUnavailable(true);
    } else if (result === "fallback") {
      signOut();
    } else {
      setError(
        "Authentication failed. Try again or sign in with your password.",
      );
    }
    setLoading(false);
  };

  const userName = session?.user?.firstName
    ? `${session.user.firstName}`
    : (session?.user?.email ?? "Welcome back");

  return (
    <SafeAreaView style={styles.safe}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Avatar / greeting */}
        <View style={styles.top}>
          <View style={styles.avatarWrap}>
            {session?.user?.avatar ? (
              <Image
                source={{ uri: session.user.avatar }}
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitial}>
                  {(
                    session?.user?.firstName?.[0] ??
                    session?.user?.email?.[0] ??
                    "?"
                  ).toUpperCase()}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.greeting}>Welcome back</Text>
          <Text style={styles.name}>{userName}</Text>
        </View>

        {/* Biometric button */}
        <View style={styles.middle}>
          {unavailable ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                Biometric unlock isn't set up on this device. Sign in with
                your password to continue.
              </Text>
            </View>
          ) : (
            <>
              <Pressable
                style={({ pressed }) => [
                  styles.biometricBtn,
                  pressed && { opacity: 0.8 },
                  loading && { opacity: 0.6 },
                ]}
                onPress={handleAuthenticate}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="large" color={Colors.primary} />
                ) : (
                  <Feather
                    name={biometricType === "face" ? "maximize" : "unlock"}
                    size={48}
                    color={Colors.primary}
                  />
                )}
              </Pressable>

              <Text style={styles.biometricLabel}>
                {loading
                  ? "Verifying…"
                  : biometricType === "face"
                    ? "Tap to use Face ID"
                    : biometricType === "fingerprint"
                      ? "Tap to use Touch ID"
                      : "Tap to authenticate"}
              </Text>

              {error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}
            </>
          )}
        </View>

        {/* Sign in with password fallback */}
        <Pressable
          style={({ pressed }) => [
            styles.fallbackBtn,
            pressed && { opacity: 0.7 },
          ]}
          onPress={signOut}
        >
          <Text style={styles.fallbackText}>Sign in with password instead</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  top: { alignItems: "center", gap: 10, marginTop: 40 },
  avatarWrap: { marginBottom: 8 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  avatarFallback: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontSize: 32, fontWeight: "600", color: "#fff" },
  greeting: { fontSize: 14, color: Colors.placeholder },
  name: { fontSize: 22, fontWeight: "600", color: Colors.foreground },
  middle: { alignItems: "center", gap: 16 },
  biometricBtn: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primaryLight,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  biometricLabel: {
    fontSize: 14,
    color: Colors.placeholder,
    fontWeight: "500",
  },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
    marginTop: 8,
  },
  errorText: { fontSize: 13, color: Colors.error, textAlign: "center" },
  fallbackBtn: { paddingVertical: 12 },
  fallbackText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "600",
    textDecoration: "underline",
  } as any,
});
