import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useShippingPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "shipping.zones.read",
    canCreate: "shipping.zones.create",
    canUpdate: "shipping.zones.update",
    canDelete: "shipping.zones.delete",
  } as const);
}
