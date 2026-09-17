import { useLocalSearchParams } from "expo-router";
import { useAppointment } from "@/features/booking/appointments/hooks/use-appointments";
import { AppointmentDetailScreen } from "@/features/booking/appointments/ui/appointment-detail-screen";

/**
 * A booking's detail view.
 *
 * Reached from the calendar, from the upcoming-bookings card, and from a
 * push notification (new_booking_request, new_booking, booking_cancelled,
 * deposit_received) deep-linking to one appointment — useAppointment
 * fetches by id, so no caller has to have it loaded already.
 */
export default function BookingDetailPage() {
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  const {
    data: appointment = null,
    isLoading,
    isError,
  } = useAppointment(appointmentId ?? null);

  return (
    <AppointmentDetailScreen
      appointment={appointment}
      isLoading={isLoading}
      isError={isError}
    />
  );
}
