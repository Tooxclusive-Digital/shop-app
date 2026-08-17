import { normalizeHost, slugify } from "../domain";

describe("normalizeHost", () => {
  it("lowercases and trims", () => {
    expect(normalizeHost("  MyStore.Com  ")).toBe("mystore.com");
  });

  it("strips a leading http:// protocol", () => {
    expect(normalizeHost("http://mystore.com")).toBe("mystore.com");
  });

  it("strips a leading https:// protocol", () => {
    expect(normalizeHost("https://mystore.com")).toBe("mystore.com");
  });

  it("strips path/query/hash from a full URL", () => {
    expect(normalizeHost("https://mystore.com/products?x=1#top")).toBe(
      "mystore.com",
    );
  });

  it("strips a port", () => {
    expect(normalizeHost("mystore.com:8080")).toBe("mystore.com");
  });

  it("strips a trailing dot", () => {
    expect(normalizeHost("mystore.com.")).toBe("mystore.com");
  });

  it("strips a leading www.", () => {
    expect(normalizeHost("www.mystore.com")).toBe("mystore.com");
  });

  it("handles all transforms combined (protocol, www, path, port, trailing dot)", () => {
    expect(normalizeHost("  HTTPS://WWW.MyStore.Com:443/path. ")).toBe(
      "mystore.com",
    );
  });

  it("returns an empty string for empty/undefined input", () => {
    expect(normalizeHost("")).toBe("");
  });
});

describe("slugify", () => {
  it("lowercases and replaces spaces with hyphens", () => {
    expect(slugify("My Store Name")).toBe("my-store-name");
  });

  it("collapses runs of non-alphanumeric characters into one hyphen", () => {
    expect(slugify("Bed & Bath!!  Home")).toBe("bed-bath-home");
  });

  it("trims leading/trailing hyphens", () => {
    expect(slugify("--Hello World--")).toBe("hello-world");
  });

  it("returns an empty string for input with no alphanumerics", () => {
    expect(slugify("!!!")).toBe("");
  });

  it("preserves numbers", () => {
    expect(slugify("Store 24/7")).toBe("store-24-7");
  });
});
