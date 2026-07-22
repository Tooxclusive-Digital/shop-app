import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useProductPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "products.read",
    canCreate: "products.create",
    canUpdate: "products.update",
    canDelete: "products.delete",
    canPublish: "products.publish",
  } as const);
}
