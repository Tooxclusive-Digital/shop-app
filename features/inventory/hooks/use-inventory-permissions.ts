import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useInventoryPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "inventory.read",
    canAdjust: "inventory.adjust",
    canReadTransfers: "inventory.transfers.read",
    canCreateTransfer: "inventory.transfers.create",
    // A transfer's steps (admin #180): each side does its own.
    canRequestTransfer: "inventory.transfers.request",
    canDispatchTransfer: "inventory.transfers.dispatch",
    canReceiveTransfer: "inventory.transfers.receive",
    canResolveTransfer: "inventory.transfers.resolve",
    canReadDispatches: "inventory.dispatches.read",
    canReadLocations: "locations.read",
    canCreateLocation: "locations.create",
    canUpdateLocation: "locations.update",
    canDeleteLocation: "locations.delete",
  } as const);
}
