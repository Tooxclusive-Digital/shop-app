import { presetToRange } from "../date-range-selector";

describe("presetToRange", () => {
  const NOW = new Date("2026-06-15T12:00:00.000Z");

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("'to' is always the current time", () => {
    const { to } = presetToRange("7d");
    expect(to).toBe(NOW.toISOString());
  });

  it("7d subtracts 7 days from now", () => {
    const { from } = presetToRange("7d");
    const expected = new Date(NOW);
    expected.setDate(expected.getDate() - 7);
    expect(from).toBe(expected.toISOString());
  });

  it("30d subtracts 30 days from now", () => {
    const { from } = presetToRange("30d");
    const expected = new Date(NOW);
    expected.setDate(expected.getDate() - 30);
    expect(from).toBe(expected.toISOString());
  });

  it("mtd starts at midnight on the 1st of this month", () => {
    const { from } = presetToRange("mtd");
    const expected = new Date(NOW);
    expected.setDate(1);
    expected.setHours(0, 0, 0, 0);
    expect(from).toBe(expected.toISOString());
  });

  it("90d subtracts 90 days from now", () => {
    const { from } = presetToRange("90d");
    const expected = new Date(NOW);
    expected.setDate(expected.getDate() - 90);
    expect(from).toBe(expected.toISOString());
  });

  it("1y subtracts 1 year from now", () => {
    const { from } = presetToRange("1y");
    const expected = new Date(NOW);
    expected.setFullYear(expected.getFullYear() - 1);
    expect(from).toBe(expected.toISOString());
  });
});
