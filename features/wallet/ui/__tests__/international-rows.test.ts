import { toRows } from "../international-rows";
import type { WalletEntry } from "../../types/wallet.type";

const entry = (o: Partial<WalletEntry>): WalletEntry => ({
  id: "e",
  kind: "sale",
  amountMinor: 0,
  currency: "NGN",
  status: "held",
  availableAt: null,
  createdAt: "2026-10-01T10:00:00.000Z",
  note: null,
  orderId: "o1",
  orderNumber: "1001",
  payoutId: null,
  ...o,
});

describe("toRows", () => {
  it("pairs a sale with its commission into one line", () => {
    const rows = toRows([
      entry({ id: "s", kind: "sale", amountMinor: 1_400_000 }),
      entry({ id: "c", kind: "commission", amountMinor: -14_000 }),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      title: "Order #1001",
      orderId: "o1",
      saleMinor: 1_400_000,
      commissionMinor: 14_000,
      netMinor: 1_386_000,
      status: "held",
    });
  });

  it("reads an available sale in a payout as 'in a payout'", () => {
    const [row] = toRows([
      entry({
        status: "available",
        payoutId: "p1",
        availableAt: "2026-10-15T00:00:00.000Z",
      }),
    ]);
    expect(row.status).toBe("in_payout");
    expect(row.payoutId).toBe("p1");
    expect(row.availableAt).toBe("2026-10-15T00:00:00.000Z");
  });

  it("keeps a refund as its own line", () => {
    const rows = toRows([
      entry({
        id: "r",
        kind: "refund",
        amountMinor: -50_000,
        orderNumber: null,
        note: "Returned",
      }),
    ]);
    expect(rows[0]).toMatchObject({
      title: "Refund",
      kind: "refund",
      netMinor: -50_000,
      note: "Returned",
    });
  });
});
