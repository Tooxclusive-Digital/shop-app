/**
 * A change the AI Assistant prepared, shown as a card under its reply, as
 * admin's. Nothing changes until the merchant presses Confirm (backend
 * AssistantActionsService).
 */
export type AssistantActionStatus =
  | "pending"
  | "running"
  | "confirmed"
  | "cancelled"
  | "expired"
  | "failed"
  | "undoing"
  | "undone";

export type AssistantActionCard = {
  id: string;
  kind: string;
  title: string;
  status: AssistantActionStatus;
  preview: {
    summary: string;
    rows: { label: string; before: string; after: string; href?: string }[];
    warnings: string[];
  };
  error: string | null;
  expiresAt: string;
  undoUntil: string | null;
};

export type ZuriMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
  logId?: string | null;
  feedback?: "good" | "bad" | null;
  /** Changes this reply prepared, each with Confirm. */
  actions?: AssistantActionCard[];
};
