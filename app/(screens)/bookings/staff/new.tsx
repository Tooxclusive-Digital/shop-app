import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { ResourceFormScreen } from "@/features/booking/resources/ui/resource-form-screen";

export default function NewStaffPage() {
  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate anyOf={["bookings.resources.create"]} name="New staff member">
        <ResourceFormScreen />
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}
