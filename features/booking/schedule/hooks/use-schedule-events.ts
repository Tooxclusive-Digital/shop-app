import { useMemo } from "react";
import { useAppointments } from "@/features/booking/appointments/hooks/use-appointments";
import type { Appointment } from "@/features/booking/appointments/types/appointment.type";
import type { ScheduleEvent } from "../types/schedule-event.type";

function appointmentToEvent(a: Appointment): ScheduleEvent {
  return {
    id: `appointment:${a.id}`,
    source: "appointment",
    title: a.guestName,
    startAt: a.startAt,
    endAt: a.endAt,
    status: a.status,
    appointmentId: a.id,
    serviceId: a.serviceId,
    resourceId: a.resourceId,
    priceMinor: a.priceMinor,
    currency: a.currency,
  };
}

// Events for the visible calendar range. Currently sources only our own
// appointments — see schedule-event.type.ts for why the shape is
// source-agnostic (leaves room for an external-calendar sync later).
export function useScheduleEvents(range: { from: string; to: string }) {
  const { appointments, isLoading } = useAppointments({
    from: range.from,
    to: range.to,
  });

  // Memoized so MonthGrid's React.memo isn't defeated by a fresh array
  // identity every render — with 27 mounted months, that would re-render
  // all of them on any unrelated state change in the parent.
  const events: ScheduleEvent[] = useMemo(
    () => appointments.map(appointmentToEvent),
    [appointments],
  );

  return { events, isLoading };
}
