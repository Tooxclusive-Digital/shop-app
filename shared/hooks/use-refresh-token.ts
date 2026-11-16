import { APP_VERSION_HEADERS } from "@/shared/api/app-version";
import { useAuthStore } from "../store/auth-store";
import { BackendTokens } from "../types/session.types";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export const useRefreshToken = () => {
  const { session, signOut, updateTokens } = useAuthStore();

  return async function refreshToken(): Promise<string | null> {
    const refresh = session?.backendTokens?.refreshToken;

    if (!refresh) {
      await signOut();
      return null;
    }

    let resp: Response;
    try {
      resp = await fetch(`${BACKEND_URL}/api/auth/refresh`, {
        method: "POST",
        headers: {
          authorization: `Refresh ${refresh}`,
          ...APP_VERSION_HEADERS,
        },
      });
    } catch {
      // Network failure, not an auth failure — never sign the cashier out
      // because the connection blipped. Keep the session; the request that
      // triggered the refresh fails and will succeed on retry.
      throw new Error("network");
    }

    // Only a real rejection of the refresh token ends the session. A 5xx
    // (server restarting, flaky proxy) is transient — keep the session.
    if (resp.status === 401 || resp.status === 403) {
      await signOut();
      return null;
    }
    if (!resp.ok) {
      // The status goes with it: a 429 pauses refreshing (use-axios-auth).
      throw Object.assign(new Error("refresh-unavailable"), {
        status: resp.status,
      });
    }

    const refreshedTokens: BackendTokens = await resp.json();

    const nextTokens: BackendTokens = {
      accessToken: refreshedTokens.accessToken,
      refreshToken: session.backendTokens.refreshToken,
      expiresIn: refreshedTokens.expiresIn,
      accessTokenExpiresAt: Date.now() + refreshedTokens.expiresIn * 1000,
    };

    await updateTokens(nextTokens);
    return nextTokens.accessToken;
  };
};
