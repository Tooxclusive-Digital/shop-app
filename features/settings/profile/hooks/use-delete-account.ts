import { useMutation } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export function useDeleteAccount() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (password: string) => {
      await axios.delete("/api/auth/account", { data: { password } });
    },
  });
}
