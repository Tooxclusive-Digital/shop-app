import { useState } from "react";
import { router } from "expo-router";
import { resetPasswordApi } from "../model/reset-password.api";

export const useResetPassword = (token: string) => {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const resetPassword = async (
    password: string,
    passwordConfirmation: string,
  ) => {
    setError(null);
    setLoading(true);

    try {
      const data = await resetPasswordApi.resetPassword({
        token,
        password,
        passwordConfirmation,
      });

      if (data?.error) {
        setError(data.error);
        return;
      }

      setDone(true);
      setTimeout(() => router.replace("/(auth)/login"), 1500);
    } catch (err: any) {
      setError(err?.message ?? "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return { resetPassword, error, loading, done };
};
