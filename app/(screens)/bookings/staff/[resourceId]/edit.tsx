import { useLocalSearchParams } from "expo-router";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { ResourceFormScreen } from "@/features/booking/resources/ui/resource-form-screen";

export default function EditStaffPage() {
  const { resourceId } = useLocalSearchParams<{ resourceId: string }>();
  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate anyOf={["bookings.resources.update"]} name="Staff member">
        <ResourceFormScreen resourceId={resourceId} />
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}
