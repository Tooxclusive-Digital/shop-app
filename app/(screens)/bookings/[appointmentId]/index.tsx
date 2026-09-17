import { useLocalSearchParams, router } from "expo-router";
import { useAppointment } from "@/features/booking/appointments/hooks/use-appointments";
import { AppointmentDetailSheet } from "@/features/booking/appointments/ui/appointment-detail-sheet";

/**
 * A booking's detail view is a modal sheet (AppointmentDetailSheet),
 * normally opened from local state on the calendar tab
 * (schedule-calendar-screen.tsx's viewingAppointmentId). This route
 * exists so a push notification (new_booking_request, new_booking,
 * booking_cancelled, deposit_received) can deep-link straight to one
 * specific appointment without needing the calendar screen's own state —
 * useAppointment fetches by id independently of whatever's loaded there.
 */
export default function BookingDetailPage() {
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  const {
    data: appointment = null,
    isLoading,
    isError,
  } = useAppointment(appointmentId ?? null);

  return (
    <AppointmentDetailSheet
      open
      onClose={() => router.back()}
      appointment={appointment}
      isLoading={isLoading}
      isError={isError}
    />
  );
}
