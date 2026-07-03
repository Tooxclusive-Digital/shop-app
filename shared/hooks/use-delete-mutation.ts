import { Alert } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../store/auth-store";
import useAxiosAuth from "./use-axios-auth";

type RefetchKey = string | string[] | Array<{ key: string; params?: unknown }>;

type DeleteMutationParams = {
  endpoint: string;
  successMessage?: string;
  refetchKey?: RefetchKey;
  onSuccess?: () => void;
  onError?: (errorMsg: string) => void;
};

export function useDeleteMutation({
  endpoint,
  successMessage = "Deleted successfully!",
  refetchKey,
  onSuccess,
  onError,
}: DeleteMutationParams) {
  const queryClient = useQueryClient();
  const { session } = useAuthStore();
  const axiosInstance = useAxiosAuth();

  const remove = async (
    setError?: (msg: string) => void,
    onClose?: () => void,
  ) => {
    try {
      const res = await axiosInstance.delete(endpoint, {
        headers: {
          Authorization: `Bearer ${session?.backendTokens?.accessToken}`,
        },
      });

      if (res.status === 200 || res.status === 204) {
        Alert.alert("Success", successMessage);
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

        onSuccess?.();
      }
    } catch (error: any) {
      const msg = error?.response?.data?.message ?? "An error occurred";
      setError?.(msg);
      Alert.alert("Error", msg);
      onError?.(msg);
    }
  };

  return remove;
}
