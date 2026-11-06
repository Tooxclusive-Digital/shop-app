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
  type MoreSection,
} from "../data/more-sections";

/**
 * The More tab's sections: the drawer's sections, built and filtered the
 * same way (permissions lock, plan and plugins hide, a bookings store
 * with no products has no Stock), plus a Sales group so Quotes, Invoices
 * and Payments are found by name rather than only behind the Orders
 * tab's gear.
 *
 * A bookings store's bottom bar is Home, Calendar, Services, Customers
 * and More, so Orders and Products move into Sales here.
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
  // More tab it's a row under Sales.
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
    ],
  };

  const sections = filterSections(
    [sales, ...built.filter((s) => s.slug !== "products")],
    permissions,
    subscription?.plan?.name,
    navContext?.plugins,
  );

  return { sections, isBookingsStore };
}
