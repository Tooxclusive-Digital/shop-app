import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useServiceCategoryPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "bookings.services.read",
    canCreate: "bookings.services.create",
    canUpdate: "bookings.services.update",
    canDelete: "bookings.services.delete",
  } as const);
}
