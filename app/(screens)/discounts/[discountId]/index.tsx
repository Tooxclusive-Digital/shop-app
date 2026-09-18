import { useLocalSearchParams } from "expo-router";
import { DiscountFormScreen } from "@/features/discounts/ui/discount-form-screen";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

export default function EditDiscountRoute() {
  const { discountId } = useLocalSearchParams<{ discountId: string }>();
  return (
    <PermissionScreenGate anyOf={["discounts.update"]} name="Discounts">
      <DiscountFormScreen discountId={discountId} />
    </PermissionScreenGate>
  );
}
