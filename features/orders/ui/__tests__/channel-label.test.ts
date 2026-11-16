import { channelLabel } from "../order-summary-card";

describe("channelLabel", () => {
  it("names a channel as New order showed it", () => {
    expect(channelLabel("manual")).toBe("Walk-in");
    expect(channelLabel("whatsapp")).toBe("WhatsApp");
    expect(channelLabel("tiktok")).toBe("TikTok");
  });

  it("keeps the website and the till as they were", () => {
    expect(channelLabel("online")).toBe("Online store");
    expect(channelLabel("pos")).toBe("POS");
  });

  it("capitalises a channel it doesn't know, and dashes nothing", () => {
    expect(channelLabel("phone_order")).toBe("Phone order");
    expect(channelLabel(null)).toBe("—");
  });
});
