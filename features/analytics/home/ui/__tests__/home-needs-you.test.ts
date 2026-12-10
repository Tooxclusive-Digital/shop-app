import { commerceNeedsYou, needsYouFor } from "../home-needs-you";

const rows = commerceNeedsYou(
  { onHold: 2, paid: 3 },
  { dispatchRequestsCount: 1, newQuotesCount: 4 },
  5,
);
const all = {
  "on-hold": true,
  "to-fulfil": true,
  dispatch: true,
  quotes: true,
  "low-stock": true,
} as const;
const keys = (r: { key: string }[]) => r.map((row) => row.key);

describe("needsYouFor", () => {
  it("gives an owner every row they can open", () => {
    expect(keys(needsYouFor(rows, "owner", all))).toEqual([
      "on-hold",
      "to-fulfil",
      "dispatch",
      "quotes",
      "low-stock",
    ]);
    expect(
      keys(needsYouFor(rows, "owner", { ...all, dispatch: false })),
    ).toEqual(["on-hold", "to-fulfil", "quotes", "low-stock"]);
  });

  it("keeps each role to its own work, as the admin does", () => {
    expect(keys(needsYouFor(rows, "sales", all))).toEqual([
      "on-hold",
      "quotes",
    ]);
    expect(keys(needsYouFor(rows, "warehouse_staff", all))).toEqual([
      "dispatch",
      "low-stock",
    ]);
    expect(keys(needsYouFor(rows, "inventory_manager", all))).toEqual([
      "to-fulfil",
      "dispatch",
      "low-stock",
    ]);
    expect(needsYouFor(rows, "marketing", all)).toEqual([]);
  });

  it("drops a role's row they can't open", () => {
    expect(
      needsYouFor(rows, "warehouse_staff", {
        ...all,
        dispatch: false,
        "low-stock": false,
      }),
    ).toEqual([]);
  });

  it("counts a figure the backend left out as nothing waiting", () => {
    const bare = commerceNeedsYou({ onHold: 0, paid: 0 }, {});
    expect(bare.map((row) => row.count)).toEqual([0, 0, 0, 0, 0]);
  });
});
