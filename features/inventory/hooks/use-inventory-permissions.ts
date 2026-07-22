import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useInventoryPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "inventory.read",
    canAdjust: "inventory.adjust",
    canReadTransfers: "inventory.transfers.read",
    canCreateTransfer: "inventory.transfers.create",
    canUpdateTransfer: "inventory.transfers.update",
    canReadDispatches: "inventory.dispatches.read",
    canReadLocations: "locations.read",
    canCreateLocation: "locations.create",
    canUpdateLocation: "locations.update",
    canDeleteLocation: "locations.delete",
  } as const);
}
