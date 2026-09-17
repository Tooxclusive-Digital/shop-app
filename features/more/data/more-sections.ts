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
 *   Business / Stock / Promotions  → operational, opened repeatedly
 *   Getting Paid · Store Settings  → configured once, rarely revisited
 *   My Account · Help              → about the user, not the store
 *
 * Two rules hold this together:
 *
 *   1. Every section is an accordion. A single-destination row alongside
 *      expandable ones made the list read as two different kinds of thing;
 *      one shape is easier to scan even though it costs a tap.
 *   2. No section holds more than five items. Past that a list stops being
 *      scannable and the section is really two ideas wearing one label.
 *
 * Titles are written for someone running a shop, not someone who knows the
 * codebase — "Stock" over "Inventory", "Promotions" over "Marketing".
 */
const MAX_ITEMS_PER_SECTION = 5;
export function buildSections(
  pendingDispatchCount: number,
  // True for a bookings merchant, whose tab bar is Home/Calendar/Services/
  // Products/Orders (see (tabs)/_layout.tsx) — Customers and Analytics
  // both give up their slots there, so they show up here instead of
  // becoming unreachable.
  showCustomers = false,
  /**
   * Drops the possessive from two titles. "My Website" and "My Account"
   * read naturally for someone running their own shop, but an operation
   * with several stores and a finance team does not think of them as
   * theirs personally.
   */
  isEnterprise = false,
): MoreSection[] {
  return [
    // Everything a merchant opens to see how the shop is doing. Customers
    // only appears here for a bookings merchant, whose tab bar gave the
    // slot to Calendar (see (tabs)/_layout.tsx); for everyone else it is
    // still a tab and would be a second way in.
    {
      title: "Business",
      slug: "business",
      icon: "bar-chart",
      items: [
        {
          label: "Analytics",
          icon: "bar-chart",
          route: "/(screens)/analytics",
          permissions: ["analytics.read"],
        },
        {
          label: "Reports",
          icon: "bar-chart-2",
          route: "/(screens)/reports",
          permissions: ["reports.read"],
        },
        {
          label: "Expenses",
          icon: "trending-down",
          route: "/(screens)/expenses",
          permissions: ["expenses.read"],
        },
        ...(showCustomers
          ? [
              {
                label: "Customers",
                icon: "users",
                route: "/(screens)/customers",
                permissions: ["customers.read"],
              },
            ]
          : []),
      ],
    },
    // "Finance" (Abandoned Carts, Quotes, Invoices, Payments Received) moved
    // out of here into the Sales tab's own "Manage sales" gear menu (see
    // manage-sales-sheet.tsx) — same treatment as Products/Booking: a
    // feature-scoped hub reached in 2 taps from its tab, instead of being
    // buried as rows in this generic list.
    {
      title: "Stock",
      slug: "inventory",
      icon: "layers",
      // Bundles/Barcodes/Reviews moved out of here into the Products tab's
      // own "Manage products" gear menu (see manage-products-sheet.tsx) —
      // same pattern as booking's ManageBookingSheet: a feature-scoped hub
      // reached in 2 taps from its tab, instead of being buried as rows in
      // this generic list.
      items: [
        {
          // Distinct from the section's own "layers": this is the
          // count-on-hand view, not the whole area.
          label: "Stock Overview",
          icon: "package",
          route: "/(screens)/inventory",
          permissions: ["inventory.read"],
        },
        {
          // "activity" reads as a log of what happened; Transfers below
          // keeps "repeat" for stock moving between locations.
          label: "Stock History",
          icon: "activity",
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
          badge: pendingDispatchCount > 0 ? pendingDispatchCount : undefined,
          permissions: ["inventory.dispatches.read"],
        },
      ],
    },
    {
      title: "Promotions",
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
        {
          label: "Blog Posts",
          icon: "book-open",
          route: "/(screens)/blog",
          permissions: ["blog.posts.read"],
        },
        {
          label: "Files",
          icon: "folder",
          route: "/(screens)/files",
          permissions: ["media.upload"],
        },
      ],
    },
    {
      // Split out of the old 8-item "Store Settings": how money reaches the
      // merchant is a different job from how goods reach the customer, and
      // together they were the longest list in the drawer.
      title: "Getting Paid",
      slug: "getting-paid",
      icon: "credit-card",
      items: [
        {
          label: "Payment Methods",
          icon: "credit-card",
          route: "/(screens)/settings/payment-methods",
          permissions: ["payments.read"],
        },
        {
          // Not filed under invoices, where these used to live: the same
          // accounts appear on invoices, at checkout, on quotes and in
          // booking deposit emails.
          label: "Bank Accounts",
          icon: "credit-card",
          route: "/(screens)/bank-accounts",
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
      title: "Delivery",
      slug: "delivery-payments",
      icon: "truck",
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
          label: "Store Locations",
          icon: "briefcase",
          route: "/(screens)/settings/locations",
          permissions: ["locations.read"],
        },
      ],
    },
    {
      title: isEnterprise ? "Storefront" : "My Website",
      slug: "website",
      icon: "layout",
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
          // stores.update, not stores.read — switching/editing a theme is
          // itself an edit action, same gate as "Edit Website" above it.
          // A read-only user should see this locked, not openable.
          permissions: ["stores.update"],
        },
      ],
    },
    {
      title: isEnterprise ? "Account" : "My Account",
      slug: "account",
      icon: "user",
      // Delete Account is split into its own group, separated from the
      // routine settings above it — it was previously just another row in
      // the same flat list as Team/Activity Log, too easy to tap into by
      // mistake for something irreversible.
      items: [],
      groups: [
        {
          // Untitled: it would repeat the section heading directly above
          // it. Only Danger Zone below needs a label of its own, to keep
          // an irreversible action visually apart from routine settings.
          title: "",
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
              label: "Recent Changes",
              icon: "clock",
              route: "/(screens)/settings/audit",
              permissions: ["audit.logs.read"],
            },
          ],
        },
        {
          title: "Danger Zone",
          items: [
            {
              label: "Delete Account",
              icon: "trash-2",
              route: "/(screens)/settings/delete-account",
              destructive: true,
            },
          ],
        },
      ],
    },
    {
      // Kept top-level rather than folded into Account: support is what you
      // reach for when you're stuck, so it shouldn't be hidden a tap deeper.
      title: "Help",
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

/**
 * Sections that have outgrown the scannable limit.
 *
 * Counted per visible list rather than per section: a section split into
 * titled groups (Account's routine settings vs. its Danger Zone) reads as
 * separate short lists under one heading, which is the thing the limit is
 * protecting. A single ungrouped section is its own list.
 *
 * Exported so a test can assert the rule rather than leaving it to a code
 * review to notice — a sixth item is easy to add and invisible until
 * someone opens that accordion on a small phone.
 */
export function oversizedSections(sections: MoreSection[]): string[] {
  return sections
    .filter((s) =>
      s.groups
        ? s.groups.some((g) => g.items.length > MAX_ITEMS_PER_SECTION)
        : s.items.length > MAX_ITEMS_PER_SECTION,
    )
    .map((s) => s.slug);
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
