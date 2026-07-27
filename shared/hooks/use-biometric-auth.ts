import * as LocalAuthentication from "expo-local-authentication";
import { useAuthStore } from "@/shared/store/auth-store";
import { useRefreshToken } from "@/shared/hooks/use-refresh-token";

export function useBiometricAuth() {
  const { signOut, session } = useAuthStore();
  const refreshToken = useRefreshToken();

  const isAvailable = async () => {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return compatible && enrolled;
  };

  const authenticate = async (): Promise<
    "success" | "fallback" | "failed" | "unavailable"
  > => {
    try {
      const available = await isAvailable();
      if (!available) return "unavailable";

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Verify your identity to continue",
        fallbackLabel: "Use password instead",
        disableDeviceFallback: false,
      });

      if (!result.success) return "failed";

      // Use existing refresh token hook — same flow as 401 intercept
      const newToken = await refreshToken();
      if (!newToken) return "fallback";

      return "success";
    } catch {
      return "failed";
    }
  };

  return { authenticate, isAvailable, signOut, session };
}
