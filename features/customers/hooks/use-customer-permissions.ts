import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useCustomerPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "customers.read",
    canUpdate: "customers.update",
  } as const);
}
