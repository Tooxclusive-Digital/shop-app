import { CreateCustomerScreen } from "@/features/customers/ui/create-customer-screen";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

// customers.update, not a create permission — there isn't one; the list
// screen gates its own Add button on the same check.
export default function NewCustomerPage() {
  return (
    <PermissionScreenGate anyOf={["customers.update"]} name="Customers">
      <CreateCustomerScreen />
    </PermissionScreenGate>
  );
}
