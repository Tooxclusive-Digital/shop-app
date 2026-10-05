import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import { Session, BackendTokens } from "../types/session.types";

const TOKENS_KEY = "auth_tokens";
const USER_KEY = "auth_user";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthStore = {
  session: Session | null;
  status: AuthStatus;
  setSession: (session: Session) => Promise<void>;
  updateTokens: (tokens: BackendTokens) => Promise<void>;
  setOnboardingCompleted: (value: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  hydrate: () => Promise<void>;
};

export const useAuthStore = create<AuthStore>((set, get) => ({
  session: null,
  status: "loading",

  hydrate: async () => {
    try {
      const tokensRaw = await SecureStore.getItemAsync(TOKENS_KEY);
      const userRaw = await SecureStore.getItemAsync(USER_KEY);

      if (tokensRaw && userRaw) {
        const backendTokens: BackendTokens = JSON.parse(tokensRaw);
        const user = JSON.parse(userRaw);

        // A stale access token is fine to hydrate as authenticated — the
        // axios interceptor (use-axios-auth) already refreshes it
        // transparently on the first request that gets a 401, same as any
        // other expiry during a live session.
        set({ session: { user, backendTokens }, status: "authenticated" });
        return;
      }

      set({ session: null, status: "unauthenticated" });
    } catch {
      set({ session: null, status: "unauthenticated" });
    }
  },

  setSession: async (session) => {
    await SecureStore.setItemAsync(
      TOKENS_KEY,
      JSON.stringify(session.backendTokens),
    );
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(session.user));
    set({ session, status: "authenticated" });
  },

  updateTokens: async (tokens) => {
    const current = get().session;
    if (!current) return;
    const updated: Session = { ...current, backendTokens: tokens };
    await SecureStore.setItemAsync(TOKENS_KEY, JSON.stringify(tokens));
    set({ session: updated, status: "authenticated" });
  },

  setOnboardingCompleted: async (value) => {
    const current = get().session;
    if (!current || current.user.onboardingCompleted === value) return;
    const user = { ...current.user, onboardingCompleted: value };
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    set({ session: { ...current, user } });
  },

  signOut: async () => {
    await SecureStore.deleteItemAsync(TOKENS_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
    set({ session: null, status: "unauthenticated" });
  },
}));
