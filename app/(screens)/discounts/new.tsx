import { DiscountFormScreen } from "@/features/discounts/ui/discount-form-screen";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

export default function NewDiscountRoute() {
  return (
    <PermissionScreenGate anyOf={["discounts.create"]} name="Discounts">
      <DiscountFormScreen />
    </PermissionScreenGate>
  );
}
