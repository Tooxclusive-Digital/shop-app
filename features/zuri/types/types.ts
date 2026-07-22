export type ZuriMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
  logId?: string | null;
  feedback?: "good" | "bad" | null;
};
