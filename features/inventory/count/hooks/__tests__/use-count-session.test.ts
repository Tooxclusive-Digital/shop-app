import { renderHook, act } from "@testing-library/react-native";
import { useCountSession } from "../use-count-session";

const line = (variantId: string, systemQty: number | null = null) => ({
  variantId,
  barcode: `bc-${variantId}`,
  productName: "Tee",
  variantTitle: "Large / Blue",
  sku: `sku-${variantId}`,
  systemQty,
});

describe("useCountSession", () => {
  it("counts repeat scans of one barcode as a single line", async () => {
    const { result } = await renderHook(() => useCountSession());

    await act(async () => {
      result.current.add(line("v1"));
      result.current.add(line("v1"));
      result.current.add(line("v1"));
    });

    expect(result.current.lines).toHaveLength(1);
    expect(result.current.lines[0].counted).toBe(3);
    expect(result.current.totals.units).toBe(3);
  });

  it("moves a rescanned line to the top", async () => {
    const { result } = await renderHook(() => useCountSession());

    await act(async () => {
      result.current.add(line("v1"));
      result.current.add(line("v2"));
      result.current.add(line("v1"));
    });

    expect(result.current.lines.map((l) => l.variantId)).toEqual(["v1", "v2"]);
    expect(result.current.lines[0].counted).toBe(2);
  });

  it("lets a typed quantity replace a scanned tally", async () => {
    const { result } = await renderHook(() => useCountSession());

    await act(async () => {
      result.current.add(line("v1"));
      result.current.setCounted("v1", 24);
    });

    expect(result.current.lines[0].counted).toBe(24);
  });

  it("never lets a typed quantity go negative", async () => {
    const { result } = await renderHook(() => useCountSession());

    await act(async () => {
      result.current.add(line("v1"));
      result.current.setCounted("v1", -5);
    });

    expect(result.current.lines[0].counted).toBe(0);
  });

  it("reports variance against the system figure, ignoring unresolved lines", async () => {
    const { result } = await renderHook(() => useCountSession());

    await act(async () => {
      // Counted 5, system says 3 -> +2
      result.current.add({ ...line("v1", 3), counted: 5 });
      // Counted 2, system says 4 -> -2
      result.current.add({ ...line("v2", 4), counted: 2 });
      // No system figure — must not count toward variance.
      result.current.add({ ...line("v3", null), counted: 9 });
    });

    expect(result.current.totals.variance).toBe(0);
    expect(result.current.totals.mismatched).toBe(2);
    expect(result.current.totals.units).toBe(16);
  });

  it("clears everything on cancel", async () => {
    const { result } = await renderHook(() => useCountSession());

    await act(async () => {
      result.current.add(line("v1"));
      result.current.add(line("v2"));
      result.current.clear();
    });

    expect(result.current.lines).toHaveLength(0);
    expect(result.current.totals.units).toBe(0);
  });
});
