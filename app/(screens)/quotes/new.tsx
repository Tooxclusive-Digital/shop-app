import { NewQuoteScreen } from "@/features/quotes/ui/new-quote-screen";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

export default function NewQuotePage() {
  return (
    <PermissionScreenGate anyOf={["quotes.create"]} name="Quotes">
      <NewQuoteScreen />
    </PermissionScreenGate>
  );
}
