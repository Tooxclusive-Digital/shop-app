import { useEffect } from "react";
import { axiosInstance } from "../api/axios";
import { useAuthStore } from "../store/auth-store";
import { useRefreshToken } from "./use-refresh-token";
import { Session } from "../types/session.types";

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
      try {
        const newToken = await latestRefreshToken();
        prevRequest.headers["Authorization"] = `Bearer ${newToken}`;
        return axiosInstance(prevRequest);
      } catch {
        return Promise.reject(error);
      }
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
