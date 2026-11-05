import { NewOrderScreen } from "@/features/orders/ui/new-order-screen";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

export default function NewOrderPage() {
  return (
    <PermissionScreenGate anyOf={["orders.manual.create"]} name="Orders">
      <NewOrderScreen />
    </PermissionScreenGate>
  );
}
