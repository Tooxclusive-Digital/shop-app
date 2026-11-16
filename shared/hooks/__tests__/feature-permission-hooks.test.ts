import { renderHook } from "@testing-library/react-native";
import { useProductPermissions } from "@/features/products/hooks/use-product-permissions";
import { useCustomerPermissions } from "@/features/customers/hooks/use-customer-permissions";
import { useTeamPermissions } from "@/features/settings/team/hooks/use-team-permissions";
import { useQuotePermissions } from "@/features/quotes/hooks/use-quote-permissions";
import { useAppointmentPermissions } from "@/features/booking/appointments/hooks/use-appointment-permissions";
import { useServiceCategoryPermissions } from "@/features/booking/service-categories/hooks/use-service-category-permissions";
import { useResourcePermissions } from "@/features/booking/resources/hooks/use-resource-permissions";
import { useServicePermissions } from "@/features/booking/services/hooks/use-service-permissions";
import { useServiceAddonPermissions } from "@/features/booking/service-addons/hooks/use-service-addon-permissions";
import { useDiscountPermissions } from "@/features/discounts/hooks/use-discount-permissions";
import { useLoyaltyPermissions } from "@/features/loyalty/hooks/use-loyalty-permissions";
import { useShippingPermissions } from "@/features/shipping/hooks/use-shipping-permissions";
import { useBlogPermissions } from "@/features/blog/hooks/use-blog-permissions";
import { useInventoryPermissions } from "@/features/inventory/hooks/use-inventory-permissions";
import { useCampaignPermissions } from "@/features/campaigns/hooks/use-campaign-permissions";
import { useCollectionPermissions } from "@/features/collections/hooks/use-collection-permissions";
import { usePaymentMethodPermissions } from "@/features/billing/hooks/use-payment-method-permissions";
import { useBillingPermissions } from "@/features/billing/hooks/use-billing-permissions";
import { useReviewPermissions } from "@/features/reviews/hooks/use-review-permissions";
import { useMediaPermissions } from "@/features/media/hooks/use-media-permissions";

/**
 * These feature-level hooks are all thin wrappers over usePermissionCheck
 * (already unit-tested for its own AND/grant logic) — a static
 * flag-name -> permission-key map passed straight through. The engine is
 * covered elsewhere; what's worth locking down here is that each map's
 * permission strings are correct and that granting exactly those strings
 * turns every flag on. A typo'd permission key (e.g. "product.read"
 * instead of "products.read") would silently leave a feature locked for
 * everyone who should have access — this is the regression this table
 * guards against.
 */
const CASES: {
  name: string;
  hook: (permissions: readonly string[]) => Record<string, boolean>;
  permissions: string[];
}[] = [
  {
    name: "useProductPermissions",
    hook: useProductPermissions,
    permissions: [
      "products.read",
      "products.create",
      "products.update",
      "products.delete",
      "products.publish",
    ],
  },
  {
    name: "useCustomerPermissions",
    hook: useCustomerPermissions,
    permissions: [
      "customers.read",
      "customers.update",
      "customers.credit.adjust",
    ],
  },
  {
    name: "useTeamPermissions",
    hook: useTeamPermissions,
    permissions: [
      "users.read",
      "roles.manage",
      "permissions.manage",
      "users.invite",
    ],
  },
  {
    name: "useQuotePermissions",
    hook: useQuotePermissions,
    permissions: [
      "quotes.read",
      "quotes.create",
      "quotes.update",
      "quotes.delete",
      "quotes.convert",
    ],
  },
  {
    name: "useAppointmentPermissions",
    hook: useAppointmentPermissions,
    permissions: [
      "bookings.appointments.read",
      "bookings.appointments.create",
      "bookings.appointments.update",
    ],
  },
  {
    name: "useServiceCategoryPermissions",
    hook: useServiceCategoryPermissions,
    permissions: [
      "bookings.services.read",
      "bookings.services.create",
      "bookings.services.update",
      "bookings.services.delete",
    ],
  },
  {
    name: "useResourcePermissions",
    hook: useResourcePermissions,
    permissions: [
      "bookings.resources.read",
      "bookings.resources.create",
      "bookings.resources.update",
      "bookings.resources.delete",
    ],
  },
  {
    name: "useServicePermissions",
    hook: useServicePermissions,
    permissions: [
      "bookings.services.read",
      "bookings.services.create",
      "bookings.services.update",
      "bookings.services.delete",
    ],
  },
  {
    name: "useServiceAddonPermissions",
    hook: useServiceAddonPermissions,
    permissions: [
      "bookings.services.read",
      "bookings.services.create",
      "bookings.services.update",
      "bookings.services.delete",
    ],
  },
  {
    name: "useDiscountPermissions",
    hook: useDiscountPermissions,
    permissions: [
      "discounts.manage_view",
      "discounts.create",
      "discounts.update",
      "discounts.delete",
    ],
  },
  {
    name: "useLoyaltyPermissions",
    hook: useLoyaltyPermissions,
    permissions: ["loyalty.read", "loyalty.manage"],
  },
  {
    name: "useShippingPermissions",
    hook: useShippingPermissions,
    permissions: [
      "shipping.zones.read",
      "shipping.zones.create",
      "shipping.zones.update",
      "shipping.zones.delete",
    ],
  },
  {
    name: "useBlogPermissions",
    hook: useBlogPermissions,
    permissions: [
      "blog.posts.read",
      "blog.posts.create",
      "blog.posts.update",
      "blog.posts.publish",
      "blog.posts.delete",
    ],
  },
  {
    name: "useInventoryPermissions",
    hook: useInventoryPermissions,
    permissions: [
      "inventory.read",
      "inventory.adjust",
      "inventory.transfers.read",
      "inventory.transfers.create",
      "inventory.transfers.request",
      "inventory.transfers.dispatch",
      "inventory.transfers.receive",
      "inventory.transfers.resolve",
      "inventory.dispatches.read",
      "locations.read",
      "locations.create",
      "locations.update",
      "locations.delete",
    ],
  },
  {
    name: "useCampaignPermissions",
    hook: useCampaignPermissions,
    permissions: ["campaigns.read", "campaigns.manage"],
  },
  {
    name: "useCollectionPermissions",
    hook: useCollectionPermissions,
    permissions: [
      "categories.read",
      "categories.create",
      "categories.update",
      "categories.delete",
    ],
  },
  {
    name: "usePaymentMethodPermissions",
    hook: usePaymentMethodPermissions,
    permissions: ["payments.read", "payments.write"],
  },
  {
    name: "useBillingPermissions",
    hook: useBillingPermissions,
    permissions: [
      "billing.invoices.read",
      "billing.invoices.createFromOrder",
      "billing.invoices.updateDraft",
      "billing.invoices.issue",
      "payments.read",
      "payments.write",
      "billing.taxes.read",
      "billing.taxes.create",
      "billing.taxes.update",
      "billing.taxes.delete",
    ],
  },
  {
    name: "useReviewPermissions",
    hook: useReviewPermissions,
    permissions: ["reviews.read", "reviews.moderate"],
  },
  {
    name: "useMediaPermissions",
    hook: useMediaPermissions,
    permissions: ["media.upload"],
  },
];

describe.each(CASES)("$name", ({ hook, permissions }) => {
  it("grants every flag when the user has all of the hook's permissions", async () => {
    const { result } = await renderHook(() => hook(permissions));
    for (const value of Object.values(result.current)) {
      expect(value).toBe(true);
    }
    // Guard against an accidentally empty map slipping through unnoticed.
    expect(Object.keys(result.current).length).toBeGreaterThan(0);
  });

  it("denies every flag when the user has no permissions", async () => {
    const { result } = await renderHook(() => hook([]));
    for (const value of Object.values(result.current)) {
      expect(value).toBe(false);
    }
  });
});
