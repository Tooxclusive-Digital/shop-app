import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useCollectionPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "categories.read",
    canCreate: "categories.create",
    canUpdate: "categories.update",
    canDelete: "categories.delete",
  } as const);
}
