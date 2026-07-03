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
      headers: { "Content-Type": "application/json" },
    });

    const data = await response.json();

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
