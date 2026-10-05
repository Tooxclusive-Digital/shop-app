import { useState } from "react";
import { useAuthStore } from "@/shared/store/auth-store";
import { registerApi } from "./register.api";
import type { RegisterValues } from "./register.schema";

export const useRegister = () => {
  const { setSession } = useAuthStore();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const register = async (values: RegisterValues) => {
    setError(null);
    setLoading(true);

    const slug = values.companyName.trim().toLowerCase().replace(/\s+/g, "-");

    try {
      const { user, backendTokens, permissions } = await registerApi.register(
        values,
        slug,
      );

      await setSession({
        user: {
          ...user,
          permissions: permissions ?? [],
          // A new account has no store yet; AuthRedirect takes it to setup.
          onboardingCompleted: false,
        },
        backendTokens: {
          ...backendTokens,
          accessTokenExpiresAt: Date.now() + backendTokens.expiresIn * 1000,
        },
      });
    } catch (err: any) {
      setError(err?.message ?? "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return { register, error, loading };
};
