import { APP_VERSION_HEADERS } from "@/shared/api/app-version";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export type CustomLoginPayload = {
  email: string;
  password: string;
};

export const loginApi = {
  async customLogin(payload: CustomLoginPayload) {
    const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: "POST",
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json", ...APP_VERSION_HEADERS },
    });

    const data = await response.json();

    // fetch never throws on non-2xx status, so a 429 falls through to the
    // generic "no user/backendTokens" fallback below unless checked first —
    // this must run before that check.
    if (response.status === 429) {
      return {
        error: "Too many login attempts. Please wait a few minutes and try again.",
      };
    }

    // Mirror the same error handling your Next.js route does
    if (
      data?.message === "Invalid email or password" ||
      data?.message === "Invalid credentials"
    ) {
      return { error: "Invalid credentials" };
    }

    if (data?.status === "verification_required") {
      return { requiresVerification: true, tempToken: data.tempToken };
    }

    if (!data?.user || !data?.backendTokens) {
      return { error: "Invalid response from server" };
    }

    return data;
  },
};
