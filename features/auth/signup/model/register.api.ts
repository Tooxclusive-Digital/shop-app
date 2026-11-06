import { APP_VERSION_HEADERS } from "@/shared/api/app-version";
import type { RegisterValues } from "./register.schema";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export const registerApi = {
  async register(values: RegisterValues, slug: string) {
    const response = await fetch(`${BACKEND_URL}/api/companies/register`, {
      method: "POST",
      // country comes from the form now — it was hardcoded to Nigeria,
      // which silently put every non-Nigerian merchant in the wrong
      // market and currency.
      body: JSON.stringify({
        ...values,
        slug,
        role: "owner",
      }),
      headers: { "Content-Type": "application/json", ...APP_VERSION_HEADERS },
    });

    const body = await response.json();

    if (!response.ok) {
      throw new Error(body?.error?.message ?? "Registration failed");
    }

    return body.data as {
      user: {
        id: string;
        email: string;
        companyId: string;
        firstName: string;
        lastName: string;
        role: string;
      };
      backendTokens: {
        accessToken: string;
        refreshToken: string;
        expiresIn: number;
      };
      permissions: string[];
    };
  },
};
