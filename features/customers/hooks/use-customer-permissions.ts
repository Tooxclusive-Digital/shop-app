import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useCustomerPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "customers.read",
    canUpdate: "customers.update",
    // Adding or taking away store credit by hand: owners and managers.
    canAdjustCredit: "customers.credit.adjust",
  } as const);
}
