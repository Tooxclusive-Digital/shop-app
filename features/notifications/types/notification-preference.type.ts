/** The rows come from the API, which adds categories over time (Follow-ups
 * came after admin #105), so any string is accepted. */
export type NotificationCategory =
  | "orders"
  | "dispatch"
  | "bookings"
  | "follow_ups"
  | "billing"
  | "news"
  | (string & {});

/** One row of "your notifications": the label and wording come from the
 * API (backend #141). */
export type NotificationPreference = {
  category: NotificationCategory;
  label: string;
  description: string;
  email: boolean;
  push: boolean;
};

/** Someone besides the store's own address who gets its emails. */
export type StoreEmailRecipient = {
  id: string;
  userId: string | null;
  email: string;
  firstName: string | null;
  lastName: string | null;
};
