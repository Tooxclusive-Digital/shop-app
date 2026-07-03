// features/notifications/types/notification.type.ts
export type NotificationType =
  | "new_order"
  | "new_quote"
  | "dispatch_requested"
  | "payment_received"
  | "order_cancelled"
  | "low_stock"
  | "order_fulfilled";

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
  new_order: "bag-outline",
  new_quote: "document-text-outline",
  dispatch_requested: "cube-outline",
  payment_received: "card-outline",
  order_cancelled: "close-circle-outline",
  low_stock: "warning-outline",
  order_fulfilled: "checkmark-circle-outline",
};

export const NOTIFICATION_COLORS: Record<NotificationType, string> = {
  new_order: "#2563eb",
  new_quote: "#7c3aed",
  dispatch_requested: "#d97706",
  payment_received: "#16a34a",
  order_cancelled: "#dc2626",
  low_stock: "#ea580c",
  order_fulfilled: "#0891b2",
};
