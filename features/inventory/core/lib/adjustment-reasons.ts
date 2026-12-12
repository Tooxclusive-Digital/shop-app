/**
 * Why stock was added or removed by hand, as the backend takes them
 * (adjustment-reasons.ts there). Kept on the movement for the Stock
 * Losses report. Each goes one way, except a count correction and Other.
 */
export type AdjustmentReason =
  | "received"
  | "damaged"
  | "lost"
  | "own_use"
  | "count_correction"
  | "other";

export const ADJUSTMENT_REASONS: readonly {
  value: AdjustmentReason;
  label: string;
  direction: "add" | "remove" | "either";
}[] = [
  { value: "received", label: "Received from supplier", direction: "add" },
  { value: "damaged", label: "Damaged", direction: "remove" },
  { value: "lost", label: "Lost or stolen", direction: "remove" },
  { value: "own_use", label: "Own use", direction: "remove" },
  { value: "count_correction", label: "Count correction", direction: "either" },
  { value: "other", label: "Other", direction: "either" },
];

/** The reasons that fit adding or removing stock. */
export function reasonsFor(direction: "add" | "remove") {
  return ADJUSTMENT_REASONS.filter(
    (r) => r.direction === direction || r.direction === "either",
  );
}
