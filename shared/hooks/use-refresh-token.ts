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

    const resp = await fetch(`${BACKEND_URL}/api/auth/refresh`, {
      method: "POST",
      headers: {
        authorization: `Refresh ${refresh}`,
      },
    });

    if (!resp.ok) {
      await signOut();
      return null;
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
