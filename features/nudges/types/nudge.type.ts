export type NudgeType =
  | "abandoned_cart_value"
  | "low_stock_top_seller"
  | "dispatch_backlog"
  | "invoice_overdue";

export type NudgeSeverity = "info" | "warning" | "critical";

export type Nudge = {
  id: string;
  companyId: string;
  storeId: string;
  type: NudgeType;
  severity: NudgeSeverity;
  title: string;
  body: string;
  data: Record<string, unknown>;
  periodKey: string;
  dismissedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
};
