import { useMemo } from "react";

export function useOrderPermissions(permissions: string[]) {
  return useMemo(() => {
    const has = (key: string) => permissions.includes(key);
    return {
      canRead: has("orders.read"),
      canCreate: has("orders.create"),
      canUpdate: has("orders.update"),
      canRefund: has("orders.refund"),
      canCancel: has("orders.cancel"),
      canCreateManual: has("orders.manual.create"),
      canEditManual: has("orders.manual.edit"),
      canDeleteManual: has("orders.manual.delete"),
      canManageFulfillment: has("fulfillment.manage"),
      canManageReturns: has("fulfillment.manage_returns"),
    };
  }, [permissions]);
}
