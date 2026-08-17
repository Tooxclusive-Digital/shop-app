import { ScheduleCalendarScreen } from "@/features/booking/schedule/ui/schedule-calendar-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

// Gated at the tab level too (see (tabs)/_layout.tsx — the tab itself only
// shows for Andrea-theme stores with the "bookings" plan feature), but
// screen-level gates stay as a safety net for direct navigation/deep links.
export default function CalendarTab() {
  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate
        anyOf={["bookings.appointments.read"]}
        name="Schedule"
      >
        <ScheduleCalendarScreen />
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}
