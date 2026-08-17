import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useAppointmentPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "bookings.appointments.read",
    canCreate: "bookings.appointments.create",
    canUpdate: "bookings.appointments.update",
  } as const);
}
