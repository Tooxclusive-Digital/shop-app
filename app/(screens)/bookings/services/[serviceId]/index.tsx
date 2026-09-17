import { useLocalSearchParams } from "expo-router";
import { ServiceFormScreen } from "@/features/booking/services/ui/service-form-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

export default function EditServicePage() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();

  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate anyOf={["bookings.services.update"]} name="Services">
        <ServiceFormScreen serviceId={serviceId} />
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}
