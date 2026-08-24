import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  Appointment,
  AvailableSlot,
  CreateAppointmentPayload,
  UpdateAppointmentStatusPayload,
  UpdateAppointmentPaymentStatusPayload,
} from "../types/appointment.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useAppointments(opts?: {
  resourceId?: string;
  status?: string;
  from?: string;
  to?: string;
}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  const q = useQuery({
    queryKey: [
      "booking-appointments",
      activeStoreId ?? "none",
      opts?.resourceId ?? "all",
      opts?.status ?? "all",
      opts?.from ?? "",
      opts?.to ?? "",
    ],
    enabled: enabled && !!activeStoreId,
    queryFn: async (): Promise<Appointment[]> => {
      const res = await axios.get("/api/booking/appointments", {
        params: {
          storeId: activeStoreId,
          resourceId: opts?.resourceId,
          status: opts?.status,
          from: opts?.from,
          to: opts?.to,
        },
      });
      return res.data?.data ?? res.data;
    },
  });

  return {
    appointments: q.data ?? [],
    isLoading: q.isLoading,
    isFetching: q.isFetching,
    isError: q.isError,
  };
}

export function useAppointment(appointmentId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["booking-appointment", appointmentId],
    enabled: enabled && !!appointmentId,
    queryFn: async (): Promise<Appointment> => {
      const res = await axios.get(`/api/booking/appointments/${appointmentId}`);
      return res.data?.data ?? res.data;
    },
  });
}

export function useAppointmentAvailability(params: {
  serviceId: string | null;
  date: string | null;
}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  const q = useQuery({
    queryKey: [
      "booking-appointment-availability",
      activeStoreId ?? "none",
      params.serviceId,
      params.date,
    ],
    enabled: enabled && !!activeStoreId && !!params.serviceId && !!params.date,
    queryFn: async (): Promise<AvailableSlot[]> => {
      const res = await axios.get("/api/booking/appointments/availability", {
        params: {
          storeId: activeStoreId,
          serviceId: params.serviceId,
          date: params.date,
        },
      });
      return res.data?.data ?? res.data;
    },
  });

  return { slots: q.data ?? [], isLoading: q.isLoading };
}

export function useCreateAppointment() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateAppointmentPayload) => {
      const res = await axios.post("/api/booking/appointments", payload);
      return res.data?.data ?? res.data;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-appointments"] }),
  });
}

export function useUpdateAppointmentStatus(appointmentId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateAppointmentStatusPayload) => {
      const res = await axios.patch(
        `/api/booking/appointments/${appointmentId}/status`,
        payload,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-appointments"] });
      qc.invalidateQueries({
        queryKey: ["booking-appointment", appointmentId],
      });
    },
  });
}

export function useRescheduleAppointment(appointmentId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      startAt: string;
      resourceId?: string;
      force?: boolean;
    }) => {
      const res = await axios.patch(
        `/api/booking/appointments/${appointmentId}/reschedule`,
        payload,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      // The calendar view reads the same query, so this covers both the
      // old slot being vacated and the new one filling — matches
      // admin's use-appointments.ts.
      qc.invalidateQueries({ queryKey: ["booking-appointments"] });
      qc.invalidateQueries({
        queryKey: ["booking-appointment", appointmentId],
      });
    },
  });
}

export function useUpdateAppointmentPaymentStatus(appointmentId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateAppointmentPaymentStatusPayload) => {
      const res = await axios.patch(
        `/api/booking/appointments/${appointmentId}/payment-status`,
        payload,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-appointments"] });
      qc.invalidateQueries({
        queryKey: ["booking-appointment", appointmentId],
      });
      // Marking a deposit received creates/updates a real order and
      // payment behind the scenes — keep those lists in sync too,
      // matching admin's use-appointments.ts.
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["billing", "payments", "list"] });
    },
  });
}
