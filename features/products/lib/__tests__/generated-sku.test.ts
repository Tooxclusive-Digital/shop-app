import { isGeneratedSku, shownSku } from "../generated-sku";

const PRODUCT = "01a1e40b-d6c2-75ca-81d5-73496b7bd812";
const VARIANT = "01a1e40b-e1f0-7a2b-9c3d-4e5f6a604b64";

describe("isGeneratedSku", () => {
  it("knows the SKU the backend made up", () => {
    expect(isGeneratedSku("01A1E4-VAR-604B64", PRODUCT, VARIANT)).toBe(true);
    expect(isGeneratedSku("01A1E4-RED-LARGE-604B64", PRODUCT, VARIANT)).toBe(
      true,
    );
  });

  it("leaves a SKU the merchant typed alone", () => {
    expect(isGeneratedSku("BED-OAK-Q", PRODUCT, VARIANT)).toBe(false);
    expect(isGeneratedSku("ANK-WRAP-01", PRODUCT, VARIANT)).toBe(false);
  });

  it("needs this variant's ending when it has the variant", () => {
    expect(isGeneratedSku("01A1E4-VAR-ABCDEF", PRODUCT, VARIANT)).toBe(false);
  });

  it("settles for six hex characters at the end without the variant", () => {
    expect(isGeneratedSku("01A1E4-VAR-604B64", PRODUCT)).toBe(true);
    expect(isGeneratedSku("01A1E4-VAR-SPRING", PRODUCT)).toBe(false);
  });
});

describe("shownSku", () => {
  it("shows the merchant's own SKU, else nothing", () => {
    expect(shownSku("BED-OAK-Q", PRODUCT, VARIANT)).toBe("BED-OAK-Q");
    expect(shownSku("01A1E4-VAR-604B64", PRODUCT, VARIANT)).toBeNull();
    expect(shownSku(null, PRODUCT, VARIANT)).toBeNull();
  });
});
