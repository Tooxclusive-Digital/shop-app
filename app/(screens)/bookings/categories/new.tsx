import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { ServiceCategoryFormScreen } from "@/features/booking/service-categories/ui/service-category-form-screen";

export default function NewServiceCategoryFormScreenPage() {
  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate anyOf={["bookings.services.read"]} name="Category">
        <ServiceCategoryFormScreen />
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}
