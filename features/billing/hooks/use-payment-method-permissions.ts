import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function usePaymentMethodPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "payments.read",
    canWrite: "payments.write",
  } as const);
}
