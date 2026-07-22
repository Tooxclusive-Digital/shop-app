import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useQuotePermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "quotes.read",
    canCreate: "quotes.create",
    canUpdate: "quotes.update",
    canDelete: "quotes.delete",
    canConvert: "quotes.convert",
  } as const);
}
