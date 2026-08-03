export type MoreItem = {
  label: string;
  icon: string;
  route?: string;
  comingSoon?: boolean;
  /** Set at render time when the user lacks the required permission. */
  locked?: boolean;
  onPress?: () => void;
  destructive?: boolean;
  badge?: number;
  permissions?: string[];
};

export type MoreSection = {
  title: string;
  /** Stable key used as the drill-down route param. */
  slug: string;
  /** Shown on the top-level category row. */
  icon: string;
  /** Optional grouping label inside the drill-down screen. */
  groups?: { title: string; items: MoreItem[] }[];
  items: MoreItem[];
  /**
   * Makes the row a direct link rather than a drill-down. For sections that
   * are really a single destination — no point tapping through a list of one.
   */
  route?: string;
  permissions?: string[];
  /** Set at render time when a route-backed section is out of reach. */
  locked?: boolean;
};

/**
 * Top-level categories are grouped by *what the user is doing*, not by which
 * backend domain a feature belongs to:
 *
 *   Finance / Inventory / Marketing  → operational, opened repeatedly
 *   Store Setup                      → configured once, rarely revisited
 *   Account · Support                → about the user, not the store
 *
 * That split is why Shipping/Tax/Website all sit together under Store Setup
 * rather than in their own rows — they're all one-time configuration.
 */
export function buildSections(pendingDispatchCount: number): MoreSection[] {
  return [
    {
      // A single destination, so it links straight through instead of
      // opening a drill-down containing one row.
      title: "Analytics",
      slug: "analytics",
      icon: "bar-chart",
      route: "/(screens)/analytics",
      permissions: ["analytics.read"],
      items: [],
    },
    {
      title: "Finance",
      slug: "finance",
      // Not dollar-sign: Feather has no Naira glyph and a $ misrepresents a
      // Nigerian business. pie-chart stays currency-neutral.
      icon: "pie-chart",
      items: [
        {
          label: "Abandoned Carts",
          icon: "shopping-cart",
          route: "/(screens)/abandoned-carts",
          permissions: ["orders.read"],
        },
        {
          label: "Quotes",
          icon: "book-open",
          route: "/(screens)/quotes",
          permissions: ["quotes.read"],
        },
        {
          label: "Invoices",
          icon: "file-text",
          route: "/(screens)/invoices",
          permissions: ["billing.invoices.read"],
        },
        {
          label: "Payments Received",
          icon: "credit-card",
          route: "/(screens)/payments",
          permissions: ["payments.read"],
        },
      ],
    },
    {
      title: "Products & Inventory",
      slug: "inventory",
      icon: "layers",
      // Products folded in here: bundles/barcodes/reviews are all "what I
      // sell", which is the same question as "how much do I have". Both names
      // stay in the title so neither is undiscoverable.
      groups: [
        {
          title: "Products",
          items: [
            {
              label: "Bundles",
              icon: "box",
              route: "/(screens)/products/bundles",
              permissions: ["products.catalog.read"],
            },
            {
              label: "Barcodes",
              icon: "grid",
              route: "/(screens)/products/barcodes",
              permissions: ["products.catalog.read"],
            },
            {
              label: "Reviews",
              icon: "star",
              route: "/(screens)/reviews",
              permissions: ["reviews.read"],
            },
          ],
        },
        {
          title: "Stock",
          items: [
            {
              label: "Overview",
              icon: "layers",
              route: "/(screens)/inventory",
              permissions: ["inventory.read"],
            },
            {
              label: "Stock Movements",
              icon: "repeat",
              route: "/(screens)/inventory/movements",
              permissions: ["inventory.transfers.read"],
            },
            {
              label: "Transfers",
              icon: "repeat",
              route: "/(screens)/inventory/transfers",
              permissions: ["inventory.transfers.read"],
            },
            {
              label: "Dispatches",
              icon: "truck",
              route: "/(screens)/inventory/dispatches",
              badge:
                pendingDispatchCount > 0 ? pendingDispatchCount : undefined,
              permissions: ["inventory.dispatches.read"],
            },
          ],
        },
      ],
      items: [],
    },
    {
      title: "Marketing",
      slug: "marketing",
      icon: "radio",
      items: [
        {
          label: "Campaigns",
          icon: "radio",
          route: "/(screens)/campaigns",
          permissions: ["campaigns.read"],
        },
        {
          label: "Discounts",
          icon: "tag",
          route: "/(screens)/discounts",
          permissions: ["discounts.manage_view"],
        },
        {
          label: "Loyalty",
          icon: "gift",
          route: "/(screens)/loyalty",
          permissions: ["loyalty.read"],
        },
        // Content was a 2-item section; Files/Blogpost are marketing-adjacent
        // so they fold in here rather than holding their own top-level row.
        {
          label: "Files",
          icon: "folder",
          route: "/(screens)/files",
          permissions: ["media.upload"],
        },
        {
          label: "Blogpost",
          icon: "book-open",
          route: "/(screens)/blog",
          permissions: ["blog.posts.read"],
        },
      ],
    },
    {
      title: "Store Setup",
      slug: "store-setup",
      icon: "sliders",
      // Everything here is configure-once. Grouped so an 8-item screen still
      // scans as three short lists rather than one long one.
      groups: [
        {
          title: "Delivery & Payments",
          items: [
            {
              label: "Shipping",
              icon: "truck",
              route: "/(screens)/shipping/options",
              permissions: ["shipping.zones.read"],
            },
            {
              label: "Pickup Locations",
              icon: "map-pin",
              route: "/(screens)/shipping/pickup",
              permissions: ["shipping.zones.read"],
            },
            {
              label: "Locations",
              icon: "briefcase",
              route: "/(screens)/settings/locations",
              permissions: ["locations.read"],
            },
            {
              label: "Payment Methods",
              icon: "credit-card",
              route: "/(screens)/settings/payment-methods",
              permissions: ["payments.read"],
            },
            {
              label: "Tax Settings",
              icon: "file-text",
              route: "/(screens)/settings/tax",
              permissions: ["billing.taxes.read"],
            },
          ],
        },
        {
          title: "Website",
          items: [
            {
              label: "Edit Website",
              icon: "edit-3",
              route: "/(screens)/online-store/customise",
              permissions: ["stores.update"],
            },
            {
              label: "Themes",
              icon: "layout",
              route: "/(screens)/online-store/themes",
              permissions: ["stores.read"],
            },
          ],
        },
      ],
      items: [],
    },
    {
      title: "Account & Billing",
      slug: "account",
      icon: "user",
      items: [
        {
          label: "Profile",
          icon: "user",
          route: "/(screens)/settings/profile",
        },
        {
          label: "Business Details",
          icon: "briefcase",
          route: "/(screens)/settings/business",
          permissions: ["stores.read"],
        },
        {
          label: "Billing & Credits",
          icon: "credit-card",
          route: "/(screens)/billing",
          permissions: ["credits.read"],
        },
        {
          label: "Team",
          icon: "users",
          route: "/(screens)/settings/team",
          permissions: ["users.read"],
        },
        {
          label: "Activity Log",
          icon: "clock",
          route: "/(screens)/settings/audit",
          permissions: ["audit.logs.read"],
        },
        {
          label: "Delete Account",
          icon: "trash-2",
          route: "/(screens)/settings/delete-account",
          destructive: true,
        },
      ],
    },
    {
      // Kept top-level rather than folded into Account: support is what you
      // reach for when you're stuck, so it shouldn't be hidden a tap deeper.
      title: "Support & Feedback",
      slug: "support",
      icon: "help-circle",
      items: [
        {
          label: "Help & Support",
          icon: "help-circle",
          route: "/(screens)/support/help",
        },
        {
          label: "Rate Our App",
          icon: "star",
          route: "/(screens)/support/rate",
        },
        {
          label: "Send Feedback",
          icon: "message-circle",
          route: "/(screens)/support/feedback",
        },
      ],
    },
  ];
}

/** All items in a section, whether flat or grouped. */
export function sectionItems(section: MoreSection): MoreItem[] {
  return section.groups
    ? section.groups.flatMap((g) => g.items)
    : section.items;
}

export function filterSections(
  sections: MoreSection[],
  userPermissions: string[],
): MoreSection[] {
  // Same behavior as the admin: entries the user can't access stay visible
  // but disabled, so the app doesn't feel like features are missing.
  const lock = (item: MoreItem): MoreItem => ({
    ...item,
    locked:
      !!item.permissions &&
      !item.permissions.some((p) => userPermissions.includes(p)),
  });

  return sections.map((section) => ({
    ...section,
    // Route-backed sections carry their own permission; drill-downs derive
    // their state from the items inside them instead.
    locked:
      !!section.permissions &&
      !section.permissions.some((p) => userPermissions.includes(p)),
    items: section.items.map(lock),
    groups: section.groups?.map((g) => ({
      ...g,
      items: g.items.map(lock),
    })),
  }));
}
