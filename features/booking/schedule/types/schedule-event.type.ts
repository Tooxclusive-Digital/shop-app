// Generic calendar event shape the Schedule grid renders — deliberately
// not tied to the Appointment type. Today every event comes from our own
// appointments table (source: "appointment"); the shape leaves room for
// a future external-calendar sync without changing the grid/day-cell code.
export type ScheduleEventSource = "appointment" | "google";

export type ScheduleEvent = {
  id: string;
  source: ScheduleEventSource;
  title: string;
  startAt: string;
  endAt: string;
  status: string;
  appointmentId?: string; // present when source === "appointment"
  /** Resolved to a name by the grids, which already hold the service
   * list — carrying the id keeps this shape free of a service lookup. */
  serviceId?: string;
  /** Who it's with (the staff member), for the day list's "· Amaka". */
  resourceId?: string;
  /** Smallest currency unit, or null where the service is custom-priced
   * and no amount was agreed at booking time. */
  priceMinor?: number | null;
  currency?: string;
};
