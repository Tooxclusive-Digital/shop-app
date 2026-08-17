import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useResourcePermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "bookings.resources.read",
    canCreate: "bookings.resources.create",
    canUpdate: "bookings.resources.update",
    canDelete: "bookings.resources.delete",
  } as const);
}
