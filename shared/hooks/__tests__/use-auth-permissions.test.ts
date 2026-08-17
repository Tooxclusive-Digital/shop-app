import { parsePermissions } from "../use-auth-permissions";

describe("parsePermissions", () => {
  it("returns an empty array for null/undefined", () => {
    expect(parsePermissions(null)).toEqual([]);
    expect(parsePermissions(undefined)).toEqual([]);
  });

  it("returns an empty array for an empty string", () => {
    expect(parsePermissions("")).toEqual([]);
  });

  it("returns the array as-is when raw is already an array", () => {
    const perms = ["orders.read", "products.update"];
    expect(parsePermissions(perms)).toBe(perms);
  });

  it("parses a JSON-encoded string array", () => {
    expect(parsePermissions('["orders.read","products.update"]')).toEqual([
      "orders.read",
      "products.update",
    ]);
  });

  it("returns an empty array for malformed JSON", () => {
    expect(parsePermissions("{not valid json")).toEqual([]);
  });

  it("returns an empty array for non-string, non-array values", () => {
    expect(parsePermissions(42)).toEqual([]);
    expect(parsePermissions({ foo: "bar" })).toEqual([]);
  });
});
