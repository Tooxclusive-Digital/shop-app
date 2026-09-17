import {
  buildSections,
  filterSections,
  oversizedSections,
  sectionItems,
  type MoreSection,
} from "../more-sections";

describe("buildSections", () => {
  it("does not offer Customers by default (it is still a tab)", () => {
    const business = buildSections(0).find((s) => s.slug === "business")!;
    expect(business.items.some((i) => i.label === "Customers")).toBe(false);
  });

  it("offers Customers under Business when the tab gave its slot to Calendar", () => {
    const business = buildSections(0, true).find((s) => s.slug === "business")!;
    const customers = business.items.find((i) => i.label === "Customers");
    expect(customers?.route).toBe("/(screens)/customers");
  });

  it("drops the possessive from two titles on Enterprise", () => {
    const standard = buildSections(0);
    const enterprise = buildSections(0, false, true);

    const titleOf = (sections: MoreSection[], slug: string) =>
      sections.find((s) => s.slug === slug)?.title;

    expect(titleOf(standard, "website")).toBe("My Website");
    expect(titleOf(standard, "account")).toBe("My Account");
    expect(titleOf(enterprise, "website")).toBe("Storefront");
    expect(titleOf(enterprise, "account")).toBe("Account");
  });

  it("changes nothing but those two titles on Enterprise", () => {
    const standard = buildSections(0);
    const enterprise = buildSections(0, false, true);

    expect(enterprise.map((s) => s.slug)).toEqual(standard.map((s) => s.slug));
    for (let i = 0; i < standard.length; i++) {
      expect(sectionItems(enterprise[i])).toEqual(sectionItems(standard[i]));
    }
  });

  it("keeps every section within the scannable item limit", () => {
    // Both shapes: the bookings variant adds an item to Business.
    expect(oversizedSections(buildSections(0))).toEqual([]);
    expect(oversizedSections(buildSections(0, true))).toEqual([]);
  });

  it("gives every section items to expand, so none is a bare row", () => {
    for (const section of buildSections(0, true)) {
      expect(sectionItems(section).length).toBeGreaterThan(0);
    }
  });

  it("only sets a Dispatches badge when there are pending dispatches", () => {
    const withPending = buildSections(3);
    const inventory = withPending.find((s) => s.slug === "inventory")!;
    const dispatchesItem = inventory.items.find(
      (i) => i.label === "Deliveries",
    );
    expect(dispatchesItem?.badge).toBe(3);
  });

  it("omits the Dispatches badge when the pending count is 0", () => {
    const withNone = buildSections(0);
    const inventory = withNone.find((s) => s.slug === "inventory")!;
    const dispatchesItem = inventory.items.find(
      (i) => i.label === "Deliveries",
    );
    expect(dispatchesItem?.badge).toBeUndefined();
  });

  it("always includes every non-conditional top-level section", () => {
    const slugs = buildSections(0).map((s) => s.slug);
    expect(slugs).toEqual([
      "business",
      "inventory",
      "marketing",
      "getting-paid",
      "delivery-payments",
      "website",
      "account",
      "support",
    ]);
  });
});

describe("sectionItems", () => {
  it("returns the flat items array for a section with no groups", () => {
    const section: MoreSection = {
      title: "Test",
      slug: "test",
      icon: "box",
      items: [{ label: "A", icon: "box" }, { label: "B", icon: "box" }],
    };
    expect(sectionItems(section)).toEqual(section.items);
  });

  it("flattens grouped items when a section has groups", () => {
    const section: MoreSection = {
      title: "Test",
      slug: "test",
      icon: "box",
      items: [],
      groups: [
        { title: "Group 1", items: [{ label: "A", icon: "box" }] },
        { title: "Group 2", items: [{ label: "B", icon: "box" }] },
      ],
    };
    expect(sectionItems(section)).toEqual([
      { label: "A", icon: "box" },
      { label: "B", icon: "box" },
    ]);
  });
});

describe("filterSections", () => {
  it("does not lock an item that has no permissions requirement", () => {
    const sections: MoreSection[] = [
      {
        title: "Test",
        slug: "test",
        icon: "box",
        items: [{ label: "Open item", icon: "box" }],
      },
    ];
    const [result] = filterSections(sections, []);
    expect(result.items[0].locked).toBe(false);
  });

  it("locks an item when the user has none of its required permissions", () => {
    const sections: MoreSection[] = [
      {
        title: "Test",
        slug: "test",
        icon: "box",
        items: [
          { label: "Gated", icon: "box", permissions: ["orders.read"] },
        ],
      },
    ];
    const [result] = filterSections(sections, ["products.read"]);
    expect(result.items[0].locked).toBe(true);
  });

  it("unlocks an item when the user has at least one required permission (OR logic)", () => {
    const sections: MoreSection[] = [
      {
        title: "Test",
        slug: "test",
        icon: "box",
        items: [
          {
            label: "Gated",
            icon: "box",
            permissions: ["orders.read", "orders.update"],
          },
        ],
      },
    ];
    const [result] = filterSections(sections, ["orders.update"]);
    expect(result.items[0].locked).toBe(false);
  });

  it("locks a route-backed section based on its own permissions, independent of its items", () => {
    const sections: MoreSection[] = [
      {
        title: "Customers",
        slug: "customers",
        icon: "users",
        route: "/(screens)/customers",
        permissions: ["customers.read"],
        items: [],
      },
    ];
    const [result] = filterSections(sections, []);
    expect(result.locked).toBe(true);
  });

  it("leaves a section unlocked when it has no permissions requirement of its own", () => {
    const sections: MoreSection[] = [
      { title: "Test", slug: "test", icon: "box", items: [] },
    ];
    const [result] = filterSections(sections, []);
    expect(result.locked).toBe(false);
  });

  it("locks items inside groups the same way as flat items", () => {
    const sections: MoreSection[] = [
      {
        title: "Test",
        slug: "test",
        icon: "box",
        items: [],
        groups: [
          {
            title: "Group",
            items: [
              { label: "Gated", icon: "box", permissions: ["a.read"] },
            ],
          },
        ],
      },
    ];
    const [result] = filterSections(sections, []);
    expect(result.groups?.[0].items[0].locked).toBe(true);
  });

  it("does not mutate the input sections", () => {
    const sections: MoreSection[] = [
      {
        title: "Test",
        slug: "test",
        icon: "box",
        items: [{ label: "A", icon: "box", permissions: ["a.read"] }],
      },
    ];
    filterSections(sections, []);
    expect(sections[0].items[0].locked).toBeUndefined();
  });
});
