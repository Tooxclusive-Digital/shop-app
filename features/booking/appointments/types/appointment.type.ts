export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "cancelled"
  | "completed"
  | "no_show";

export type Appointment = {
  id: string;
  serviceId: string;
  resourceId: string;
  customerId: string | null;
  guestName: string;
  guestEmail: string;
  guestPhone: string | null;
  startAt: string;
  endAt: string;
  partySize: number;
  priceMinor: number | null;
  currency: string;
  depositPercent: number | null;
  depositMinor: number | null;
  paymentStatus: "pending" | "succeeded" | "reversed";
  status: AppointmentStatus;
  source: "storefront" | "admin";
  customerNote: string | null;
  internalNote: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  createdAt: string;
  updatedAt: string;
  // Free-form extension point — currently used to snapshot selected
  // service_addons (name + price at booking time).
  metadata: {
    addons?: { id: string; name: string; priceMinor: number; currency: string }[];
  } | null;
};

export type AvailableSlot = {
  resourceId: string;
  startAt: string;
  endAt: string;
};

export type CreateAppointmentPayload = {
  storeId: string;
  serviceId: string;
  resourceId?: string;
  customerId?: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  startAt: string;
  partySize?: number;
  customerNote?: string;
};

export type UpdateAppointmentStatusPayload = {
  status: "confirmed" | "cancelled" | "completed" | "no_show";
  cancellationReason?: string;
  internalNote?: string;
};
