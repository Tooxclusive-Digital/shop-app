import { useListDispatches } from "@/features/inventory/dispatches/hooks/use-dispatches";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import {
  usePlanFeature,
  useBookingsEnabled,
} from "@/features/subscriptions/hooks/use-plan-feature";
import { useMySubscription } from "@/features/subscriptions/hooks/use-my-subscription";
import { isEnterprisePlan } from "@/features/subscriptions/config/plan-features.map";
import { useNavContext } from "./use-nav-context";
import {
  buildSections,
  filterSections,
  type MoreItem,
  type MoreSection,
} from "../data/more-sections";

/**
 * The More tab's sections: the drawer's sections, built and filtered the
 * same way (permissions lock, plan and plugins hide, a bookings store
 * with no products has no Stock), plus a Sales group so Quotes, Invoices
 * and Payments are found by name rather than only behind the Orders
 * tab's gear, and a Catalog group for what was behind the Products
 * tab's gear (both gears are gone).
 *
 * A bookings store's bottom bar is Home, Calendar, Services, Customers
 * and More, so Orders moves into Sales and Products into Catalog here.
 */
export function useMoreSections() {
  const { permissions } = useAuthPermissions();
  const { data: pendingDispatches = [] } = useListDispatches("pending");
  const { hasAccess: hasBookings } = usePlanFeature("bookings");
  const { bookingsEnabled } = useBookingsEnabled();
  const isBookingsStore = hasBookings && bookingsEnabled;
  const { data: subscription } = useMySubscription();
  const isEnterprise = isEnterprisePlan(subscription?.plan?.name);
  const { data: navContext } = useNavContext();
  const pluginsOffCount = navContext
    ? Object.values(navContext.plugins).filter((on) => on === false).length
    : undefined;

  const built = buildSections(
    pendingDispatches.length,
    isBookingsStore,
    navContext?.capabilities.hasMultipleLocations,
    // Plain section names ("Stock", not "My Stock"): headings in a list,
    // not the drawer's category rows.
    true,
    navContext?.capabilities.hasProducts,
    pluginsOffCount,
    // Hidden for Enterprise, and until the plan is known.
    subscription === undefined || isEnterprise,
  );

  // Products is its own route-only section for a bookings store; in the
  // More tab it leads the Catalog group instead.
  const productsSection = built.find((s) => s.slug === "products");
  const sales: MoreSection = {
    title: "Sales",
    slug: "sales",
    icon: "shopping-bag",
    items: [
      ...(isBookingsStore
        ? [
            {
              label: "Orders",
              icon: "shopping-bag",
              route: "/(drawer)/(tabs)/orders",
              permissions: ["orders.read"],
            },
          ]
        : []),
      { label: "Quotes", icon: "book-open", route: "/(screens)/quotes" },
      {
        label: "Invoices",
        icon: "file-text",
        route: "/(screens)/invoices",
        planFeature: "invoicing",
        pluginKey: "invoicing",
      },
      {
        label: "Payments received",
        icon: "credit-card",
        route: "/(screens)/payments",
      },
      {
        label: "Abandoned carts",
        icon: "shopping-cart",
        route: "/(screens)/abandoned-carts",
        planFeature: "abandonedCarts",
        pluginKey: "abandoned_carts",
      },
    ],
  };

  // What the Products tab's gear used to hold, now that More is where
  // everything else lives. A bookings store with no products sees only
  // Products here (to add the first one): collections, bundles, barcodes
  // and reviews are about stock it doesn't have.
  const noProductsYet =
    isBookingsStore && navContext?.capabilities.hasProducts === false;
  const catalog: MoreSection = {
    title: "Catalog",
    slug: "catalog",
    icon: "box",
    items: [
      ...(productsSection
        ? [
            {
              label: "Products",
              icon: productsSection.icon,
              route: productsSection.route,
              permissions: productsSection.permissions,
            },
          ]
        : []),
      ...(noProductsYet
        ? []
        : ([
            {
              label: "Collections and colours",
              icon: "folder",
              route: "/(screens)/collections",
            },
            {
              label: "Bundles",
              icon: "package",
              route: "/(screens)/products/bundles",
              planFeature: "bundles",
              pluginKey: "bundles",
            },
            {
              label: "Barcodes",
              icon: "grid",
              route: "/(screens)/products/barcodes",
              planFeature: "barcodes",
              pluginKey: "barcodes",
            },
            {
              label: "Reviews",
              icon: "star",
              route: "/(screens)/reviews",
              planFeature: "productReviews",
            },
          ] satisfies MoreItem[])),
    ],
  };

  const sections = filterSections(
    [sales, catalog, ...built.filter((s) => s.slug !== "products")],
    permissions,
    subscription?.plan?.name,
    navContext?.plugins,
  );

  return { sections, isBookingsStore };
}
