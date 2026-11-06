import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { StoreEmailsScreen } from "@/features/settings/store/ui/store-emails-screen";

export default function StoreEmailsRoute() {
  return (
    <PermissionScreenGate anyOf={["stores.read"]} name="Store emails">
      <StoreEmailsScreen />
    </PermissionScreenGate>
  );
}
