import { useState } from "react";
import { router } from "expo-router";

import { useAuthStore } from "@/shared/store/auth-store";
import { loginApi } from "../model/login.api";

export const useLogin = () => {
  const { setSession } = useAuthStore();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const login = async (email: string, password: string) => {
    setError(null);
    setLoading(true);

    try {
      const data = await loginApi.customLogin({ email, password });

      if (data?.error) {
        setError(data.error);
        return;
      }

      // 2FA branch
      if (data?.tempToken) {
        router.push({
          pathname: "/2fa" as const,
          params: {
            token: data.tempToken,
            email,
          },
        });
        return;
      }

      // Normal login — save session
      await setSession({
        user: {
          ...data.user,
          permissions: data.permissions ?? [],
          onboardingCompleted: data.onboardingCompleted,
        },
        backendTokens: {
          ...data.backendTokens,
          accessTokenExpiresAt:
            Date.now() + data.backendTokens.expiresIn * 1000,
        },
      });

      // No navigation here: AuthRedirect sends the user to setup or the
      // tabs once the session is set.
    } catch (err: any) {
      setError(err?.message ?? "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return { login, error, loading };
};
