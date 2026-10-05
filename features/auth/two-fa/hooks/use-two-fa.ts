import { useState } from "react";
import { useAuthStore } from "@/shared/store/auth-store";
import { apiVerifyCode, apiResendCode } from "../api/two-fa.api";

export function useTwoFa(tempToken: string | null) {
  const { setSession } = useAuthStore();

  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [resendVisible, setResendVisible] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const verifyCode = async (code: string) => {
    setVerifyError(null);
    setIsVerifying(true);

    try {
      const res = await apiVerifyCode({ code, tempToken });
      const data = res.data;

      if (!data.success) {
        setVerifyError(data.message ?? "Invalid code");
        return;
      }

      await setSession({
        user: {
          ...data.user,
          permissions: data.permissions ?? [],
          onboardingCompleted: data.onboardingCompleted,
        },
        backendTokens: {
          ...data.backendTokens,
          accessTokenExpiresAt: Date.now() + data.backendTokens.expiresIn,
        },
      });

      // No navigation here: AuthRedirect sends the user to setup or the
      // tabs once the session is set.
    } catch (error: any) {
      setVerifyError(
        error?.response?.data?.error?.message ?? "Verification failed",
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const resendCode = async () => {
    setResendError(null);
    setResendVisible(false);
    setIsResending(true);

    try {
      const res = await apiResendCode({ tempToken });
      const data = res.data;

      if (data.status === "error") {
        setResendError(data.message ?? "Failed to resend code");
        return;
      }

      if (data.status === "success") {
        setResendVisible(true);
      }
    } catch (error: any) {
      setResendError(
        error?.response?.data?.error?.message ?? "Failed to resend code",
      );
    } finally {
      setIsResending(false);
    }
  };

  return {
    verifyError,
    resendError,
    resendVisible,
    isResending,
    isVerifying,
    verifyCode,
    resendCode,
  };
}
