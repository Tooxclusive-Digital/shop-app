import { useEffect } from "react";
import { axiosInstance } from "../api/axios";
import { useAuthStore } from "../store/auth-store";
import { useRefreshToken } from "./use-refresh-token";

const useAxiosAuth = () => {
  const { session } = useAuthStore();
  const refreshToken = useRefreshToken();

  useEffect(() => {
    const requestIntercept = axiosInstance.interceptors.request.use(
      (config) => {
        if (!config.headers["Authorization"]) {
          config.headers["Authorization"] =
            `Bearer ${session?.backendTokens?.accessToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error),
    );

    const responseIntercept = axiosInstance.interceptors.response.use(
      (response) => response,
      async (error) => {
        const prevRequest = error?.config;
        const status = error?.response?.status;

        if (status === 401 && !prevRequest?.sent) {
          prevRequest.sent = true;
          try {
            const newToken = await refreshToken();
            prevRequest.headers["Authorization"] = `Bearer ${newToken}`;
            return axiosInstance(prevRequest);
          } catch {
            return Promise.reject(error);
          }
        }

        return Promise.reject(error);
      },
    );

    return () => {
      axiosInstance.interceptors.request.eject(requestIntercept);
      axiosInstance.interceptors.response.eject(responseIntercept);
    };
  }, [session, refreshToken]);

  return axiosInstance;
};

export default useAxiosAuth;
