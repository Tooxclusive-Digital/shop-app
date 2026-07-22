import { useState } from "react";
import { router } from "expo-router";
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
        },
        backendTokens: {
          ...backendTokens,
          accessTokenExpiresAt: Date.now() + backendTokens.expiresIn * 1000,
        },
      });

      // Imperative, on the next tick — runs after the root layout's own
      // authenticated-state <Redirect> to /(tabs) has already settled, so
      // this one wins and actually lands the user on setup. Doing this
      // synchronously in the same tick lost the race every time.
      setTimeout(() => {
        router.replace("/(screens)/setup");
      }, 0);
    } catch (err: any) {
      setError(err?.message ?? "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return { register, error, loading };
};
