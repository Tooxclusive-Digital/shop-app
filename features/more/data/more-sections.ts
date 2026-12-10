import type { PlanFeatureKey } from "@/features/subscriptions/config/plan-features.map";
import { planHasFeature } from "@/features/subscriptions/config/plan-features.map";
import type { PluginKey } from "../types/plugin.type";

export type MoreItem = {
  label: string;
  icon: string;
  /** Feather by default; "mci" renders `icon` from MaterialCommunityIcons,
   * for the few Feather doesn't have (Payout's coins). */
  iconSet?: "feather" | "mci";
  route?: string;
  /** A web-only page: the row opens this admin path in the browser
   * (Campaigns). Shown with an arrow out rather than a chevron. */
  webPath?: string;
  comingSoon?: boolean;
  /** Set at render time when the user lacks the required permission. */
  locked?: boolean;
  onPress?: () => void;
  destructive?: boolean;
  badge?: number;
  permissions?: string[];
  /** Not on the company's plan → hidden, same rule as pluginKey below.
   * There is nothing to "unlock" from here — a locked row with no way
   * to act on it just adds a dead end, so a plan-gated item is treated
   * exactly like a plugin the merchant has turned off: not shown until
   * it applies. Dispatches/Reports/Recent Changes work this way. */
  planFeature?: PlanFeatureKey;
  /** The merchant's own on/off switch (Settings → Plugins on admin) —
   * hidden outright when off. Reversible, not a purchase. */
  pluginKey?: PluginKey;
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
  /** Renders with the app's primary colour instead of the neutral row
   * style every other section shares — for a section worth noticing on
   * sight rather than blending into the list. Plugins is the only one
   * today: it controls what shows up everywhere else in the app, which
   * makes it a different kind of row from "go look at my orders". */
  accent?: boolean;
  /** A count on the row itself, for a route-backed section — same idea
   * as MoreItem.badge, but here rather than duplicating it: no
   * route-backed section has items to put a per-item badge on. Plugins
   * uses it for how many plugins are still off, so a merchant staring
   * at a thin Promotions accordion (Campaigns/Loyalty/Blog Posts all
   * hidden until turned on) has something pointing at where those went,
   * without every section needing its own "+N more" hint. */
  badge?: number;
};

/**
 * Top-level categories are grouped by *what the user is doing*, not by which
 * backend domain a feature belongs to. Ordered by how often each is opened:
 *
 *   Stock / Promotions / Getting Paid / Delivery / Storefront / Account
 *     → operational, opened repeatedly
 *   Business / Help
 *     → read-only or reached only when something's wrong, so they sink
 *       to the bottom rather than leading the list
 *
 * (Products sits before all of this — see its own comment below.)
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
 * codebase — "Stock" over "Inventory", "Promotions" over "Marketing". Five
 * of them (Stock, Promotions, Storefront, Account, Business) also go
 * possessive — "My Stock" — for everyone below Enterprise; see possessive().
 */
const MAX_ITEMS_PER_SECTION = 5;

/**
 * "My Stock", not "Stock" — for a one-person or small shop, the
 * possessive reads as their own business talking back to them; for an
 * operation big enough to be on Enterprise (several stores, a finance
 * team, staff with their own logins), the same word reads as
 * infantilising rather than personal, so it drops there. One helper
 * rather than five separate ternaries scattered through the section
 * list below, so the same rule can't drift between sections.
 */
function possessive(noun: string, isEnterprise: boolean): string {
  return isEnterprise ? noun : `My ${noun}`;
}

export function buildSections(
  pendingDispatchCount: number,
  // True for a bookings merchant, whose tab bar is Home/Calendar/Services/
  // Customers/Orders (see (tabs)/_layout.tsx) — Analytics and Products
  // both give up their slots there, so they show up here instead of
  // becoming unreachable.
  showProducts = false,
  /** Transfers move stock between locations, so one location means an
   * empty form — same reasoning as admin's hidesTransfers. Defaults to
   * true (shown) so nothing disappears while the nav context is still
   * loading; see useNavContext's "undefined counts as show" note. */
  hasMultipleLocations = true,
  /** Drops the possessive from five titles — see possessive() above. */
  isEnterprise = false,
  /** From useNavContext's capabilities.hasProducts — whether this
   * company has ever added a product. Defaults to true so Stock isn't
   * hidden for a moment before the real answer arrives; same
   * "undefined counts as show" rule as hasMultipleLocations above. */
  hasProducts = true,
  /** How many plugins are currently off — feeds Plugins' own badge
   * (see MoreSection.badge). undefined (nav context still loading)
   * shows no badge rather than a wrong number for a moment. */
  pluginsOffCount?: number,
  /** Drops Payout: Enterprise is paid out by its own Paystack account.
   * The callers also pass true while the plan is still loading, so it
   * never flashes up for them (as admin's hidesPayouts). */
  hidesPayouts = false,
): MoreSection[] {
  // A bookings merchant who has never added a product has nothing for
  // Stock to report on — same reasoning as admin's hidesProductSide.
  // Gated on showProducts (== bookingsEnabled here), not on hasProducts
  // alone: a non-bookings merchant always sells physical goods, so
  // Stock stays even the moment before their first product exists —
  // hiding it there would look like a bug, not a courtesy.
  const hidesStock = showProducts && !hasProducts;

  return [
    // Products used to be injected as the lead row inside Stock —
    // wrong parent: it's the catalog, not something in the warehouse,
    // and burying it under a "Stock" heading made it read as one of the
    // stock-count screens rather than the thing those screens describe.
    // Standalone here so it's found by its own name.
    //
    // Only rendered at all for a bookings merchant, whose tab bar gave
    // Products' slot to Customers (see (tabs)/_layout.tsx) — everyone
    // else already has it as a real tab, and this would be a second,
    // redundant way in.
    ...(showProducts
      ? [
          {
            title: "Products",
            slug: "products",
            icon: "box",
            route: "/(screens)/products",
            permissions: ["products.read"],
            items: [],
          } satisfies MoreSection,
        ]
      : []),
    // "Finance" (Abandoned Carts, Quotes, Invoices, Payments Received) moved
    // out of here into the Sales tab's own "Manage sales" gear menu (see
    // manage-sales-sheet.tsx) — same treatment as Products/Booking: a
    // feature-scoped hub reached in 2 taps from its tab, instead of being
    // buried as rows in this generic list.
    //
    // Omitted entirely for a bookings merchant with no products — see
    // hidesStock above. Everyone else always sells physical goods, so
    // this stays even before their first product exists.
    ...(hidesStock
      ? []
      : [
          {
            title: possessive("Stock", isEnterprise),
            slug: "inventory",
            icon: "layers",
            // Bundles/Barcodes/Reviews moved out of here into the Products
            // tab's own "Manage products" gear menu (see
            // manage-products-sheet.tsx) — same pattern as booking's
            // ManageBookingSheet: a feature-scoped hub reached in 2 taps
            // from its tab, instead of being buried as rows in this
            // generic list.
            items: [
              {
                // Distinct from the section's own "layers": this is the
                // count-on-hand view, not the whole area.
                label: "Stock overview",
                icon: "package",
                route: "/(screens)/inventory",
                permissions: ["inventory.read"],
              },
              {
                // "activity" reads as a log of what happened; Transfers
                // below keeps "repeat" for stock moving between locations.
                label: "Stock history",
                icon: "activity",
                route: "/(screens)/inventory/movements",
                permissions: ["inventory.transfers.read"],
              },
              ...(hasMultipleLocations
                ? [
                    {
                      label: "Transfers",
                      icon: "repeat",
                      route: "/(screens)/inventory/transfers",
                      permissions: ["inventory.transfers.read"],
                    } satisfies MoreItem,
                  ]
                : []),
              {
                label: "Dispatches",
                icon: "truck",
                route: "/(screens)/inventory/dispatches",
                badge:
                  pendingDispatchCount > 0 ? pendingDispatchCount : undefined,
                permissions: ["inventory.dispatches.read"],
                // Assumes a dedicated warehouse-handler role a self-serve
                // merchant doesn't have — same reasoning as admin's
                // dispatch plan gate.
                planFeature: "dispatch",
              },
            ],
          } satisfies MoreSection,
        ]),
    {
      title: possessive("Promotions", isEnterprise),
      slug: "marketing",
      icon: "radio",
      items: [
        {
          label: "Campaigns",
          icon: "radio",
          // Web-only since 2026-12-10: made in the web's email builder.
          webPath: "/marketing/campaigns",
          permissions: ["campaigns.read"],
          pluginKey: "campaigns",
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
          pluginKey: "loyalty",
        },
        {
          label: "Blog posts",
          icon: "book-open",
          route: "/(screens)/blog",
          permissions: ["blog.posts.read"],
          pluginKey: "blog",
        },
      ],
    },
    {
      // Split out of the old 8-item "Store Settings": how money reaches the
      // merchant is a different job from how goods reach the customer, and
      // together they were the longest list in the drawer.
      title: "Getting paid",
      slug: "getting-paid",
      icon: "credit-card",
      items: [
        // First: money on its way to the merchant's bank — Paystack's
        // payouts and SalesCenta's international wallet. Named Payout like
        // admin's sidebar row; the screen itself is titled Wallet.
        ...(hidesPayouts
          ? []
          : [
              {
                label: "Payout",
                icon: "hand-coin-outline",
                iconSet: "mci" as const,
                route: "/(screens)/wallet",
                permissions: ["billing.payments.read"],
              },
            ]),
        {
          label: "Payment methods",
          icon: "credit-card",
          route: "/(screens)/settings/payment-methods",
          permissions: ["payments.read"],
        },
        {
          // Not filed under invoices, where these used to live: the same
          // accounts appear on invoices, at checkout, on quotes and in
          // booking deposit emails.
          label: "Bank accounts",
          icon: "credit-card",
          route: "/(screens)/bank-accounts",
          permissions: ["payments.read"],
        },
        {
          label: "Tax settings",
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
          label: "Pickup locations",
          icon: "map-pin",
          route: "/(screens)/shipping/pickup",
          permissions: ["shipping.zones.read"],
        },
        {
          label: "Store locations",
          icon: "briefcase",
          route: "/(screens)/settings/locations",
          permissions: ["locations.read"],
        },
      ],
    },
    {
      // "My Website" for a small shop, "Storefront" once the company is
      // big enough to be on Enterprise — the noun itself changes here,
      // not just the possessive, so this doesn't go through
      // possessive("Storefront", ...): "My Storefront" was never the
      // wording, "My Website" was.
      title: isEnterprise ? "Storefront" : "My Website",
      slug: "website",
      icon: "layout",
      items: [
        {
          label: "Edit website",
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
        // Moved from Promotions — it's account-wide storage (every file
        // uploaded to the company, not just marketing images), and
        // "Promotions" implied it was a marketing tool specifically.
        // Storefront is the closer fit: what's uploaded here mostly
        // becomes storefront/blog imagery.
        {
          label: "Files",
          icon: "folder",
          route: "/(screens)/files",
          permissions: ["media.upload"],
        },
      ],
    },
    {
      title: possessive("Account", isEnterprise),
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
              label: "Business details",
              icon: "briefcase",
              route: "/(screens)/settings/business",
              permissions: ["stores.read"],
            },
            {
              label: "Billing and credits",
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
              label: "Recent changes",
              icon: "clock",
              route: "/(screens)/settings/audit",
              permissions: ["audit.logs.read"],
              // An audit trail for staff a solo/small team doesn't have
              // yet — same reasoning as admin's staffActivityLogs.
              planFeature: "staffActivityLogs",
            },
          ],
        },
        {
          title: "Danger zone",
          items: [
            {
              label: "Delete account",
              icon: "trash-2",
              route: "/(screens)/settings/delete-account",
              destructive: true,
            },
          ],
        },
      ],
    },
    // Read-only "how's it going" screens, not something opened while
    // doing the day's work — demoted from the lead slot it used to
    // hold. A merchant tapping into More is usually here to do
    // something (add a discount, check stock, edit the storefront),
    // and Analytics/Reports/Expenses were answering a different
    // question than that.
    {
      title: possessive("Business", isEnterprise),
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
          // The hub itself — receivables, tax and payment
          // reconciliation are desk work for a finance team. Same
          // reasoning as admin's comprehensiveReports.
          planFeature: "comprehensiveReports",
        },
        {
          label: "Expenses",
          icon: "trending-down",
          route: "/(screens)/expenses",
          permissions: ["expenses.read"],
        },
      ],
    },
    // Its own row (user decision 2026-10-05), not an item inside My
    // Website: the store picked in the switcher — its name, image, whether
    // the storefront is online, and the currencies shoppers can pay in.
    // Single destination, like Products and Plugins.
    {
      title: "Store settings",
      slug: "store-settings",
      icon: "shopping-bag",
      route: "/(screens)/settings/store",
      permissions: ["stores.read"],
      items: [],
    },
    // Single destination, not an accordion — same as Products above.
    // Was scattered across three places (a card buried in the Products
    // gear menu's individual items via pluginKey, Booking's own
    // Settings screen, Sales' own Settings screen); one screen now, one
    // door to it.
    //
    // Pushed down past the operational sections rather than sitting
    // mid-list — it's reached rarely (set once, revisit occasionally),
    // like Business and Store Settings above it. accent: true marks it
    // for a distinct visual treatment (see AccordionSection) so it
    // still reads clearly once it's down here rather than blending in.
    {
      title: "Plugins and integrations",
      slug: "plugins",
      icon: "toggle-right",
      route: "/(screens)/settings/plugins",
      items: [],
      accent: true,
      // Points at where the rest went: a plugin turned off doesn't
      // show up as a locked row in its own section any more (Campaigns/
      // Loyalty/Blog Posts just vanish from Promotions), so a merchant
      // finding a thinner-than-expected section has a number here
      // saying there's more, and one tap to go turn it on.
      badge:
        pluginsOffCount !== undefined && pluginsOffCount > 0
          ? pluginsOffCount
          : undefined,
    },
    {
      // Kept top-level rather than folded into Account: support is what you
      // reach for when you're stuck, so it shouldn't be hidden a tap deeper.
      title: "Help",
      slug: "support",
      icon: "help-circle",
      items: [
        {
          label: "Help and support",
          icon: "help-circle",
          route: "/(screens)/support/help",
        },
        {
          label: "Rate the app",
          icon: "star",
          route: "/(screens)/support/rate",
        },
        {
          label: "Send feedback",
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
  /** From useMySubscription — undefined while that request is still in
   * flight, which is treated as "keep it" (see keepByPlan) so nothing
   * flickers away for a moment before the real plan arrives. */
  planName?: string | null,
  /** From useNavContext — same "undefined/missing means keep it" rule. */
  plugins?: Partial<Record<PluginKey, boolean>>,
): MoreSection[] {
  // A plan feature the company doesn't have and a plugin the merchant
  // has turned off are treated identically: gone from the list, not
  // shown locked. There's nothing actionable about a locked row with
  // no way to act on it from here — upgrading is a Billing decision,
  // not something this list can offer.
  const keepByPlan = (item: MoreItem) =>
    !item.planFeature || !planName || planHasFeature(planName, item.planFeature);

  const keepByPlugin = (item: MoreItem) =>
    !item.pluginKey || !plugins || plugins[item.pluginKey] !== false;

  const keep = (item: MoreItem) => keepByPlan(item) && keepByPlugin(item);

  // Same behavior as the admin: a permission the user lacks stays
  // visible but disabled, so the app doesn't feel like a feature is
  // missing outright — the merchant can still see the row exists and
  // ask someone with access for it. Plan/plugin gates are different:
  // there is no one to ask, so those hide instead of locking (above).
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
    items: section.items.filter(keep).map(lock),
    groups: section.groups?.map((g) => ({
      ...g,
      items: g.items.filter(keep).map(lock),
    })),
  }));
}
