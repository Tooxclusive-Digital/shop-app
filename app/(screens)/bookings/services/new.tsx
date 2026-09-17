import { ServiceFormScreen } from "@/features/booking/services/ui/service-form-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

export default function NewServicePage() {
  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate anyOf={["bookings.services.create"]} name="Services">
        <ServiceFormScreen />
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}
