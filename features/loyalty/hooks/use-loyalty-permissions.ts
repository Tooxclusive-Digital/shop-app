import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useLoyaltyPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "loyalty.read",
    canManage: "loyalty.manage",
  } as const);
}
