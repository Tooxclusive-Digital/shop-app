import { useCallback, useMemo, useState } from "react";

/** What the session does with the numbers when it is committed. */
export type CountMode = "receiving" | "tally";

export type CountLine = {
  variantId: string;
  /** What the scanner read — kept so a line can be traced back to the
   * label on the box. */
  barcode: string;
  productName: string;
  variantTitle: string | null;
  sku: string | null;
  /** How many have been counted. Incremented per scan, or typed in for a
   * case of twenty-four. */
  counted: number;
  /** The system's figure at the counted location when the line was
   * created — null when it could not be resolved. Only meaningful for a
   * tally, where the point is the difference. */
  systemQty: number | null;
};

/**
 * A stock count, held on the device until it is committed.
 *
 * Nothing reaches the server while counting: a warehouse manager scans a
 * pallet in, reviews what the screen says, and then confirms it — or
 * cancels and starts again. Committing halfway through a count would
 * make "cancel" impossible.
 *
 * Lines are keyed by variant because barcodes are per-variant: scanning
 * the same box five times is one line reading five, not five lines.
 */
export function useCountSession() {
  const [lines, setLines] = useState<CountLine[]>([]);

  const add = useCallback(
    (line: Omit<CountLine, "counted"> & { counted?: number }) => {
      setLines((prev) => {
        const i = prev.findIndex((l) => l.variantId === line.variantId);
        const by = line.counted ?? 1;
        if (i === -1) return [...prev, { ...line, counted: by }];

        // Newest first, so the thing just scanned is under your thumb
        // rather than wherever it first appeared in a long list.
        const next = [...prev];
        const [hit] = next.splice(i, 1);
        return [{ ...hit, counted: hit.counted + by }, ...next];
      });
    },
    [],
  );

  /** Types over a scanned tally — a case of 24 is one entry, not 24 beeps. */
  const setCounted = useCallback((variantId: string, counted: number) => {
    setLines((prev) =>
      prev.map((l) =>
        l.variantId === variantId ? { ...l, counted: Math.max(0, counted) } : l,
      ),
    );
  }, []);

  const remove = useCallback((variantId: string) => {
    setLines((prev) => prev.filter((l) => l.variantId !== variantId));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const totals = useMemo(() => {
    const units = lines.reduce((sum, l) => sum + l.counted, 0);
    // Only meaningful for a tally, and only for lines whose system
    // figure resolved.
    const variance = lines.reduce(
      (sum, l) => (l.systemQty == null ? sum : sum + (l.counted - l.systemQty)),
      0,
    );
    const mismatched = lines.filter(
      (l) => l.systemQty != null && l.counted !== l.systemQty,
    ).length;
    return { lineCount: lines.length, units, variance, mismatched };
  }, [lines]);

  return { lines, add, setCounted, remove, clear, totals };
}
