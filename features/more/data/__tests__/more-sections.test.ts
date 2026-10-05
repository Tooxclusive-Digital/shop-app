import {
  buildSections,
  filterSections,
  oversizedSections,
  sectionItems,
  type MoreSection,
} from "../more-sections";

describe("buildSections", () => {
  it("does not offer a Products section by default (it is still a tab)", () => {
    expect(buildSections(0).some((s) => s.slug === "products")).toBe(false);
  });

  // Standalone top-level section now, not a row inside Stock — it's the
  // catalog, not a stock-count screen, and Stock's own heading made it
  // read as one of those when it was nested there.
  it("offers a standalone Products section when the tab gave its slot to Customers", () => {
    const products = buildSections(0, true).find((s) => s.slug === "products");
    expect(products?.route).toBe("/(screens)/products");
  });

  it("keeps Stock within the item cap now that Products has moved out", () => {
    expect(oversizedSections(buildSections(0, true))).toEqual([]);
  });

  // Was three: a card in the Products gear menu, Booking's own Settings
  // screen, Sales' own Settings screen. One route-backed section now.
  it("offers Plugins as a standalone, always-shown destination", () => {
    const plugins = buildSections(0).find((s) => s.slug === "plugins");
    expect(plugins?.route).toBe("/(screens)/settings/plugins");
  });

  // My Stock / My Promotions / My Website / My Account / My Business for
  // everyone below Enterprise — plain nouns once a company is big enough
  // to be on it. Website is the one exception in wording (not "My
  // Storefront") — the noun itself changes, not just the possessive.
  it("goes possessive on five titles by default (not Enterprise)", () => {
    const sections = buildSections(0);
    const titleOf = (slug: string) =>
      sections.find((s) => s.slug === slug)?.title;

    expect(titleOf("inventory")).toBe("My Stock");
    expect(titleOf("marketing")).toBe("My Promotions");
    expect(titleOf("website")).toBe("My Website");
    expect(titleOf("account")).toBe("My Account");
    expect(titleOf("business")).toBe("My Business");
  });

  it("drops the possessive from the same five titles on Enterprise", () => {
    const sections = buildSections(0, false, undefined, true);
    const titleOf = (slug: string) =>
      sections.find((s) => s.slug === slug)?.title;

    expect(titleOf("inventory")).toBe("Stock");
    expect(titleOf("marketing")).toBe("Promotions");
    expect(titleOf("website")).toBe("Storefront");
    expect(titleOf("account")).toBe("Account");
    expect(titleOf("business")).toBe("Business");
  });

  it("changes nothing but those five titles on Enterprise", () => {
    const standard = buildSections(0);
    const enterprise = buildSections(0, false, undefined, true);

    expect(enterprise.map((s) => s.slug)).toEqual(standard.map((s) => s.slug));
    for (let i = 0; i < standard.length; i++) {
      expect(sectionItems(enterprise[i])).toEqual(sectionItems(standard[i]));
    }
  });

  it("lists Payout under Getting Paid unless it's hidden (Enterprise)", () => {
    const labelsIn = (sections: ReturnType<typeof buildSections>) =>
      sectionItems(sections.find((s) => s.slug === "getting-paid")!).map(
        (i) => i.label,
      );

    expect(labelsIn(buildSections(0))).toContain("Payout");
    expect(
      labelsIn(buildSections(0, false, undefined, true, undefined, undefined, true)),
    ).not.toContain("Payout");
    // Not in Business any more.
    const business = buildSections(0).find((s) => s.slug === "business")!;
    expect(sectionItems(business).map((i) => i.label)).not.toContain("Payout");
  });

  it("keeps every section within the scannable item limit", () => {
    // Both shapes: the bookings variant adds a Products section.
    expect(oversizedSections(buildSections(0))).toEqual([]);
    expect(oversizedSections(buildSections(0, true))).toEqual([]);
  });

  // A route-backed section (Products) is a direct link and legitimately
  // has no items to expand — this only guards against an *accordion*
  // section accidentally ending up with nothing inside it.
  it("gives every accordion section items to expand, so none is a bare row", () => {
    for (const section of buildSections(0, true)) {
      if (section.route) continue;
      expect(sectionItems(section).length).toBeGreaterThan(0);
    }
  });

  it("only sets a Dispatches badge when there are pending dispatches", () => {
    const withPending = buildSections(3);
    const inventory = withPending.find((s) => s.slug === "inventory")!;
    const dispatchesItem = inventory.items.find(
      (i) => i.label === "Dispatches",
    );
    expect(dispatchesItem?.badge).toBe(3);
  });

  it("omits the Dispatches badge when the pending count is 0", () => {
    const withNone = buildSections(0);
    const inventory = withNone.find((s) => s.slug === "inventory")!;
    const dispatchesItem = inventory.items.find(
      (i) => i.label === "Dispatches",
    );
    expect(dispatchesItem?.badge).toBeUndefined();
  });

  // Business (read-only reporting), Store Settings and Plugins (set once,
  // revisited occasionally) and Help (reached only when something's
  // wrong) sit at the bottom — a merchant opening More is usually here to
  // do something, not to read a report.
  it("orders operational sections before Business, settings and Help", () => {
    const slugs = buildSections(0).map((s) => s.slug);
    expect(slugs).toEqual([
      "inventory",
      "marketing",
      "getting-paid",
      "delivery-payments",
      "website",
      "account",
      "business",
      "store-settings",
      "plugins",
      "support",
    ]);
  });

  // Reached rarely (set once, revisit occasionally) — pushed past the
  // operational sections rather than sitting mid-list, but marked
  // accent so it still stands out from the list once it's down here.
  it("offers Plugins with an accent flag", () => {
    const plugins = buildSections(0).find((s) => s.slug === "plugins");
    expect(plugins?.accent).toBe(true);
  });

  // Points at where a plugin-off item went (Campaigns/Loyalty/Blog
  // Posts vanish from Promotions rather than showing locked), so a
  // merchant finding a thinner-than-expected section has a number
  // saying there's more.
  it("puts the off-plugin count on Plugins' own badge", () => {
    const plugins = buildSections(0, false, true, false, true, 3).find(
      (s) => s.slug === "plugins",
    );
    expect(plugins?.badge).toBe(3);
  });

  it("shows no badge on Plugins when nothing is off", () => {
    const plugins = buildSections(0, false, true, false, true, 0).find(
      (s) => s.slug === "plugins",
    );
    expect(plugins?.badge).toBeUndefined();
  });

  it("shows no badge on Plugins while the count hasn't loaded yet", () => {
    const plugins = buildSections(0).find((s) => s.slug === "plugins");
    expect(plugins?.badge).toBeUndefined();
  });

  it("moves Files under Storefront, not Promotions", () => {
    const sections = buildSections(0);
    const website = sections.find((s) => s.slug === "website")!;
    const marketing = sections.find((s) => s.slug === "marketing")!;
    expect(website.items.some((i) => i.label === "Files")).toBe(true);
    expect(marketing.items.some((i) => i.label === "Files")).toBe(false);
  });

  // Transfers move stock between locations, so one location means an
  // empty form — same reasoning as admin's hidesTransfers.
  it("hides Transfers when the company has only one location", () => {
    const inventory = buildSections(0, false, false).find(
      (s) => s.slug === "inventory",
    )!;
    expect(inventory.items.some((i) => i.label === "Transfers")).toBe(false);
  });

  it("shows Transfers by default (undefined counts as show, same as a loading nav context)", () => {
    const inventory = buildSections(0).find((s) => s.slug === "inventory")!;
    expect(inventory.items.some((i) => i.label === "Transfers")).toBe(true);
  });

  it("shows Transfers when the company has multiple locations", () => {
    const inventory = buildSections(0, false, true).find(
      (s) => s.slug === "inventory",
    )!;
    expect(inventory.items.some((i) => i.label === "Transfers")).toBe(true);
  });

  // A bookings merchant with no products has nothing for Stock to
  // report on — same reasoning as admin's hidesProductSide.
  it("hides Stock for a bookings merchant with no products", () => {
    const slugs = buildSections(0, true, true, false, false).map(
      (s) => s.slug,
    );
    expect(slugs).not.toContain("inventory");
  });

  it("shows Stock for a bookings merchant once they have products", () => {
    const slugs = buildSections(0, true, true, false, true).map(
      (s) => s.slug,
    );
    expect(slugs).toContain("inventory");
  });

  it("shows Stock by default (undefined counts as show, same as a loading nav context)", () => {
    const slugs = buildSections(0, true).map((s) => s.slug);
    expect(slugs).toContain("inventory");
  });

  // Everyone else always sells physical goods, so Stock stays even
  // before their first product exists — only a bookings merchant loses
  // it, and only once we actually know they have none.
  it("never hides Stock for a non-bookings merchant, regardless of hasProducts", () => {
    const slugs = buildSections(0, false, true, false, false).map(
      (s) => s.slug,
    );
    expect(slugs).toContain("inventory");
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

  // A plan feature the company doesn't have is hidden outright, not
  // shown locked — there's nothing to act on from this list, so a lock
  // glyph would just be a dead end.
  it("hides an item whose plan feature the company's plan doesn't include", () => {
    const sections: MoreSection[] = [
      {
        title: "Test",
        slug: "test",
        icon: "box",
        items: [
          { label: "Dispatches", icon: "truck", planFeature: "dispatch" },
          { label: "Stock Overview", icon: "package" },
        ],
      },
    ];
    const [result] = filterSections(sections, [], "Starter");
    expect(result.items.map((i) => i.label)).toEqual(["Stock Overview"]);
  });

  it("keeps a plan-gated item once the company's plan covers it", () => {
    const sections: MoreSection[] = [
      {
        title: "Test",
        slug: "test",
        icon: "box",
        items: [
          { label: "Dispatches", icon: "truck", planFeature: "dispatch" },
        ],
      },
    ];
    const [result] = filterSections(sections, [], "Enterprise");
    expect(result.items).toHaveLength(1);
  });

  it("keeps a plan-gated item while the plan name hasn't loaded yet", () => {
    const sections: MoreSection[] = [
      {
        title: "Test",
        slug: "test",
        icon: "box",
        items: [
          { label: "Dispatches", icon: "truck", planFeature: "dispatch" },
        ],
      },
    ];
    const [result] = filterSections(sections, []);
    expect(result.items).toHaveLength(1);
  });

  it("filters plan-gated items inside groups the same way as flat items", () => {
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
              {
                label: "Recent Changes",
                icon: "clock",
                planFeature: "staffActivityLogs",
              },
              { label: "Team", icon: "users" },
            ],
          },
        ],
      },
    ];
    const [result] = filterSections(sections, [], "Starter");
    expect(result.groups?.[0].items.map((i) => i.label)).toEqual(["Team"]);
  });

  // The merchant's own on/off switch — hidden outright, same as a
  // plan-gated item, for the same reason: nothing here to act on.
  it("hides an item whose plugin the company has turned off", () => {
    const sections: MoreSection[] = [
      {
        title: "Test",
        slug: "test",
        icon: "box",
        items: [
          { label: "Campaigns", icon: "radio", pluginKey: "campaigns" },
          { label: "Discounts", icon: "tag" },
        ],
      },
    ];
    const [result] = filterSections(sections, [], undefined, {
      campaigns: false,
    });
    expect(result.items.map((i) => i.label)).toEqual(["Discounts"]);
  });

  it("keeps a plugin-gated item while plugins hasn't loaded yet", () => {
    const sections: MoreSection[] = [
      {
        title: "Test",
        slug: "test",
        icon: "box",
        items: [
          { label: "Campaigns", icon: "radio", pluginKey: "campaigns" },
        ],
      },
    ];
    const [result] = filterSections(sections, []);
    expect(result.items).toHaveLength(1);
  });

  it("keeps a plugin-gated item that is explicitly on", () => {
    const sections: MoreSection[] = [
      {
        title: "Test",
        slug: "test",
        icon: "box",
        items: [
          { label: "Campaigns", icon: "radio", pluginKey: "campaigns" },
        ],
      },
    ];
    const [result] = filterSections(sections, [], undefined, {
      campaigns: true,
    });
    expect(result.items).toHaveLength(1);
  });

  it("filters plugin-gated items inside groups the same way as flat items", () => {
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
              { label: "Campaigns", icon: "radio", pluginKey: "campaigns" },
              { label: "Team", icon: "users" },
            ],
          },
        ],
      },
    ];
    const [result] = filterSections(sections, [], undefined, {
      campaigns: false,
    });
    expect(result.groups?.[0].items.map((i) => i.label)).toEqual(["Team"]);
  });
});
