import { APP_VERSION_HEADERS } from "@/shared/api/app-version";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export type ResetPasswordPayload = {
  token: string;
  password: string;
  passwordConfirmation: string;
};

export const resetPasswordApi = {
  async resetPassword(payload: ResetPasswordPayload) {
    const response = await fetch(`${BACKEND_URL}/api/auth/reset-password`, {
      method: "POST",
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json", ...APP_VERSION_HEADERS },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      return { error: data?.message ?? "This link is invalid or has expired." };
    }

    return { success: true };
  },
};
