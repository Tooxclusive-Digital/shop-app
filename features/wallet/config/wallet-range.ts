import { format, subDays } from "date-fns";

/** The Wallet screen's date range, shared by its Local and International tabs (as on admin). */
export type RangeDays = "30" | "90" | "365";

export const RANGE_OPTIONS: { label: string; value: RangeDays }[] = [
  { label: "Last 30 days", value: "30" },
  { label: "Last 90 days", value: "90" },
  { label: "Last 12 months", value: "365" },
];

export const RANGE_LABEL: Record<RangeDays, string> = {
  "30": "Last 30 days",
  "90": "Last 90 days",
  "365": "Last 12 months",
};

export type DateRange = { from: string; to: string };

export function rangeFor(days: RangeDays, today = new Date()): DateRange {
  return {
    from: format(subDays(today, Number(days)), "yyyy-MM-dd"),
    to: format(today, "yyyy-MM-dd"),
  };
}
