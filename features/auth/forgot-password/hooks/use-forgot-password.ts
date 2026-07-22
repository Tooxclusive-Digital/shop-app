import { useState } from "react";
import { forgotPasswordApi } from "../model/forgot-password.api";

export const useForgotPassword = () => {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const requestReset = async (email: string) => {
    setError(null);
    setLoading(true);

    try {
      const data = await forgotPasswordApi.requestReset(email);

      if (data?.error) {
        setError(data.error);
        return;
      }

      setSent(true);
    } catch (err: any) {
      setError(err?.message ?? "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return { requestReset, error, loading, sent };
};
