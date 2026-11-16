import { useEffect } from "react";
import { axiosInstance } from "../api/axios";
import { useAuthStore } from "../store/auth-store";
import { useRefreshToken } from "./use-refresh-token";
import { Session } from "../types/session.types";
import { queryClient } from "../api/query-client";
import { accessErrorKind, accessErrorMessage } from "../api/access-error";

// axiosInstance is a module-level singleton, but this hook used to attach
// its interceptors inside a per-component useEffect — with 78 call sites
// all mounting/re-rendering independently, and useRefreshToken() returning
// a new function every render, that effect re-ran constantly: ejecting and
// re-attaching the *shared* interceptor stack on every render of any
// consumer, anywhere. A request in flight during that churn could lose its
// Authorization header or 401-retry handling — which looked like "the app
// stopped making API calls" with no connection to network state at all.
//
// Fix: register the interceptors exactly once at module load, and read the
// latest session/refreshToken through a mutable ref that components keep
// current — so there's one interceptor pair for the app's lifetime.
let latestSession: Session | null = null;
let latestRefreshToken: (() => Promise<string | null>) | null = null;
let refreshing: Promise<string | null> | null = null;
// After refresh answers 429, no refresh until this time: asking again on
// every failing request would keep the limit spent for the whole network.
let refreshPausedUntil = 0;
const REFRESH_PAUSE_MS = 60_000;

// A lockout answer usually arrives from several calls at once (a screen's
// worth of queries). One refresh of the subscription is enough.
let lastLockoutCheck = 0;
function recheckSubscription() {
  const now = Date.now();
  if (now - lastLockoutCheck < 15_000) return;
  lastLockoutCheck = now;
  // SubscriptionGate reads this and sends the merchant to the right
  // lockout screen (trial ended, lapsed, or Enterprise billing).
  void queryClient.invalidateQueries({ queryKey: ["subscriptions", "me"] });
}

axiosInstance.interceptors.request.use(
  (config) => {
    if (!config.headers["Authorization"]) {
      config.headers["Authorization"] =
        `Bearer ${latestSession?.backendTokens?.accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const prevRequest = error?.config;
    const status = error?.response?.status;

    if (status === 401 && !prevRequest?.sent && latestRefreshToken) {
      prevRequest.sent = true;
      if (Date.now() < refreshPausedUntil) return Promise.reject(error);
      try {
        // One refresh for every request that got a 401 meanwhile: a
        // screen's worth of queries all fail together when the token
        // expires, and ten refreshes at once used up the backend's limit
        // (30 per 10 minutes per address). A 429 there kept the session
        // with every request failing, and the app sat stuck.
        refreshing ??= latestRefreshToken().finally(() => {
          refreshing = null;
        });
        const newToken = await refreshing;
        refreshPausedUntil = 0;
        prevRequest.headers["Authorization"] = `Bearer ${newToken}`;
        return axiosInstance(prevRequest);
      } catch (refreshError) {
        if ((refreshError as { status?: number })?.status === 429) {
          refreshPausedUntil = Date.now() + REFRESH_PAUSE_MS;
        }
        return Promise.reject(error);
      }
    }

    // 402 and 403: no pop-up here, since many are expected and handled
    // where they happen (a plan limit on save, a list a role can't read).
    // Two things for every screen instead:
    // - the error says what the API said, not axios's "Request failed
    //   with status code 403", for screens that show error.message;
    // - a lapsed subscription refreshes the subscription, so the lockout
    //   screen takes over rather than raw errors on every screen.
    const kind = accessErrorKind(error);
    if (kind) {
      const message = accessErrorMessage(error);
      if (message) error.message = message;
      if (kind === "lockout") recheckSubscription();
    }

    return Promise.reject(error);
  },
);

const useAxiosAuth = () => {
  const { session } = useAuthStore();
  const refreshToken = useRefreshToken();

  useEffect(() => {
    latestSession = session;
    latestRefreshToken = refreshToken;
  });

  return axiosInstance;
};

export default useAxiosAuth;
