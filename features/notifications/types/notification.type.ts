// features/notifications/types/notification.type.ts
export type NotificationType =
  | "new_order"
  | "new_quote"
  | "dispatch_requested"
  | "payment_received"
  | "order_cancelled"
  | "low_stock"
  | "order_fulfilled"
  // A transfer's steps (admin #180): each opens the transfer.
  | "transfer_requested"
  | "transfer_declined"
  | "transfer_dispatched"
  | "transfer_received_short";

export type Notification = {
  id: string;
  createdAt: string;
  readAt: string | null;
  companyId: string;
  userId: string | null;
  type: NotificationType;
  title: string;
  body: string | null;
  data: Record<string, any> | null;
  channel: string;
};

export type NotificationUnreadCount = {
  count: number;
};

export const NOTIFICATION_ICONS: Record<NotificationType, string> = {
  new_order: "shopping-bag",
  new_quote: "file-text",
  dispatch_requested: "box",
  payment_received: "credit-card",
  order_cancelled: "x-circle",
  low_stock: "alert-triangle",
  order_fulfilled: "check-circle",
  transfer_requested: "inbox",
  transfer_declined: "x-circle",
  transfer_dispatched: "truck",
  transfer_received_short: "alert-triangle",
};

export const NOTIFICATION_COLORS: Record<NotificationType, string> = {
  new_order: "#2563eb",
  new_quote: "#7c3aed",
  dispatch_requested: "#d97706",
  payment_received: "#16a34a",
  order_cancelled: "#dc2626",
  low_stock: "#ea580c",
  order_fulfilled: "#0891b2",
  transfer_requested: "#2563eb",
  transfer_declined: "#dc2626",
  transfer_dispatched: "#0891b2",
  transfer_received_short: "#ea580c",
};
