import { Alert } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../store/auth-store";
import useAxiosAuth from "./use-axios-auth";

type RefetchKey = string | string[] | Array<{ key: string; params?: unknown }>;

type CreateMutationParams<T> = {
  endpoint: string;
  successMessage?: string;
  refetchKey?: RefetchKey;
  onSuccess?: (created: unknown) => void;
  onError?: (errorMsg: string) => void;
};

export function useCreateMutation<T>({
  endpoint,
  successMessage = "Created successfully!",
  refetchKey,
  onSuccess,
  onError,
}: CreateMutationParams<T>) {
  const queryClient = useQueryClient();
  const { session } = useAuthStore();
  const axiosInstance = useAxiosAuth();

  const create = async (
    data?: T,
    setError?: (msg: string) => void,
    resetForm?: () => void,
    onClose?: () => void,
  ) => {
    try {
      const res = await axiosInstance.post(endpoint, data, {
        headers: {
          Authorization: `Bearer ${session?.backendTokens?.accessToken}`,
        },
      });

      if (res.data) {
        Alert.alert("Success", successMessage);
        resetForm?.();
        onClose?.();

        if (refetchKey) {
          const keys =
            typeof refetchKey === "string" ? refetchKey.split(" ") : refetchKey;

          keys.forEach((item) => {
            if (typeof item === "string") {
              queryClient.invalidateQueries({ queryKey: [item] });
            } else {
              queryClient.invalidateQueries({
                queryKey: [item.key, item.params],
              });
            }
          });
        }

        onSuccess?.(res.data);
        return res.data;
      }
    } catch (error: any) {
      const msg = error?.response?.data?.message ?? "An error occurred";
      setError?.(msg);
      Alert.alert("Error", msg);
      onError?.(msg);
    }
  };

  return create;
}
