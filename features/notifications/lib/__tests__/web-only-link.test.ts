import { webOnlyNotificationUrl } from "../web-only-link";

describe("webOnlyNotificationUrl", () => {
  it("sends the morning summary to Follow-ups", () => {
    expect(webOnlyNotificationUrl("follow_ups_due", {})).toBe(
      "https://app.salescenta.com/sales/follow-ups",
    );
  });

  it("opens the deal when there is one", () => {
    expect(webOnlyNotificationUrl("added_to_deal", { dealId: "d1" })).toBe(
      "https://app.salescenta.com/sales/pipeline/d1",
    );
    expect(webOnlyNotificationUrl("follow_up_assigned", { dealId: "d2" })).toBe(
      "https://app.salescenta.com/sales/pipeline/d2",
    );
  });

  it("lands on the board for a bulk hand-over", () => {
    expect(webOnlyNotificationUrl("added_to_deal", {})).toBe(
      "https://app.salescenta.com/sales/pipeline",
    );
  });

  it("leaves everything the app handles alone", () => {
    expect(webOnlyNotificationUrl("new_order", { orderId: "o1" })).toBeNull();
    expect(webOnlyNotificationUrl(undefined, undefined)).toBeNull();
  });
});
