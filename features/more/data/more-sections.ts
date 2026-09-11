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
export function buildSections(
  pendingDispatchCount: number,
  // True only when the tab bar has swapped Customers out for Calendar
  // (Andrea theme + "bookings" plan feature — see (tabs)/_layout.tsx) —
  // Customers still needs a way in, so it shows up here instead.
  showCustomers = false,
): MoreSection[] {
  return [
    ...(showCustomers
      ? [
          {
            title: "Customers",
            slug: "customers",
            icon: "users",
            route: "/(screens)/customers",
            permissions: ["customers.read"],
            items: [],
          } satisfies MoreSection,
        ]
      : []),
    // "Finance" (Abandoned Carts, Quotes, Invoices, Payments Received) moved
    // out of here into the Sales tab's own "Manage sales" gear menu (see
    // manage-sales-sheet.tsx) — same treatment as Products/Booking: a
    // feature-scoped hub reached in 2 taps from its tab, instead of being
    // buried as rows in this generic list.
    {
      title: "Inventory",
      slug: "inventory",
      icon: "layers",
      // Bundles/Barcodes/Reviews moved out of here into the Products tab's
      // own "Manage products" gear menu (see manage-products-sheet.tsx) —
      // same pattern as booking's ManageBookingSheet: a feature-scoped hub
      // reached in 2 taps from its tab, instead of being buried as rows in
      // this generic list.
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
          badge: pendingDispatchCount > 0 ? pendingDispatchCount : undefined,
          permissions: ["inventory.dispatches.read"],
        },
      ],
    },
    // Below Inventory, not above it: stock is a daily job, while an
    // expense or a report is what a merchant opens when closing the
    // month. Sections of their own rather than rows under something
    // else — an expense is not a sale, and a report is not a sub-task of
    // anything in this list.
    {
      title: "Expenses",
      slug: "expenses",
      icon: "trending-down",
      route: "/(screens)/expenses",
      permissions: ["expenses.read"],
      items: [],
    },
    {
      title: "Reports",
      slug: "reports",
      icon: "bar-chart-2",
      route: "/(screens)/reports",
      permissions: ["reports.read"],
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
      // Was a nested group inside "Store Setup" (More → Store Setup →
      // Delivery & Payments → item) — pulled up to its own top-level
      // section to cut a layer of nesting, same treatment Inventory
      // already got. No dedicated tab exists for this cluster (unlike
      // Products/Booking), so a gear-menu hub isn't an option — flattening
      // the More entry is the next-best fix.
      title: "Delivery & Payments",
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
      title: "Website",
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
      title: "Account & Billing",
      slug: "account",
      icon: "user",
      // Delete Account is split into its own group, separated from the
      // routine settings above it — it was previously just another row in
      // the same flat list as Team/Activity Log, too easy to tap into by
      // mistake for something irreversible.
      items: [],
      groups: [
        {
          title: "Account & Billing",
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
