import { SetupStoreSchema } from "../setup-store.schema";

const store = {
  name: "Ivory Lane",
  slug: "ivory-lane",
  domain: "ivorylane.salescenta.com",
  defaultCurrency: "NGN",
};

describe("SetupStoreSchema", () => {
  it("lets the optional industry be skipped", () => {
    // Skipped, or picked and then unpicked: both used to fail, and
    // "Launch my store" did nothing.
    expect(SetupStoreSchema.safeParse(store).success).toBe(true);
    expect(SetupStoreSchema.safeParse({ ...store, industry: "" }).success).toBe(true);
  });

  it("takes a short industry typed under Other", () => {
    expect(SetupStoreSchema.safeParse({ ...store, industry: "Art" }).success).toBe(true);
  });

  it("still caps the industry at 64 characters, as the server does", () => {
    const long = { ...store, industry: "x".repeat(65) };
    expect(SetupStoreSchema.safeParse(long).success).toBe(false);
  });

  it("explains a name that makes no address, in terms of the name", () => {
    const result = SetupStoreSchema.safeParse({ ...store, slug: "" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(
      "Use at least one letter or number in the name",
    );
  });
});
