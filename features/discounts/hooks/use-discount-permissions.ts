import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useDiscountPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "discounts.manage_view",
    canCreate: "discounts.create",
    canUpdate: "discounts.update",
    canDelete: "discounts.delete",
  } as const);
}
