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
};
