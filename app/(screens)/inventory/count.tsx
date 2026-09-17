import { StockCountScreen } from "@/features/inventory/count/ui/stock-count-screen";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

export default function StockCountRoute() {
  return (
    <PermissionScreenGate anyOf={["inventory.adjust"]} name="Count Stock">
      <StockCountScreen />
    </PermissionScreenGate>
  );
}
