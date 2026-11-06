import { useLocalSearchParams } from "expo-router";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { ServiceAddonFormScreen } from "@/features/booking/service-addons/ui/service-addon-form-screen";

export default function EditServiceAddonFormScreenPage() {
  const { addonId } = useLocalSearchParams<{ addonId: string }>();
  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate anyOf={["bookings.services.read"]} name="Add-on">
        <ServiceAddonFormScreen addonId={addonId} />
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}
