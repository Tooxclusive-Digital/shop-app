import { APP_VERSION_HEADERS } from "@/shared/api/app-version";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export const forgotPasswordApi = {
  async requestReset(email: string) {
    const response = await fetch(`${BACKEND_URL}/api/auth/password-reset`, {
      method: "POST",
      body: JSON.stringify({ email }),
      headers: { "Content-Type": "application/json", ...APP_VERSION_HEADERS },
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      return { error: data?.message ?? "Something went wrong. Please try again." };
    }

    return { success: true };
  },
};
