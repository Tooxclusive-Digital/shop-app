import type {
  OnboardingChecklist,
  OnboardingTaskKey,
} from "../types/onboarding.type";

export const onboardingTaskLabels: Record<
  OnboardingTaskKey,
  { label: string; route: string }
> = {
  payment_setup: {
    label: "Set up payments",
    route: "/(screens)/settings/payment-methods",
  },
  online_store_customization: {
    label: "Customize your online store",
    route: "/(screens)/online-store/customise",
  },
  shipping_setup: {
    label: "Set up shipping",
    route: "/(screens)/shipping/options",
  },
  products_added: {
    label: "Add your first products",
    route: "/(screens)/products/create",
  },
  tax_review: {
    label: "Review your tax settings",
    route: "/(screens)/settings/tax",
  },
  services_added: {
    label: "Add your first service",
    route: "/(screens)/bookings/services",
  },
  // Availability is per-resource, so there is no single screen for it —
  // the staff list is where you pick whose hours to set.
  availability_set: {
    label: "Set your availability",
    route: "/(screens)/bookings/staff",
  },
};

/**
 * The order the next task is picked in: what gets a first sale comes
 * first (docs/simple-by-default). Something to sell, then a way to be
 * paid, then the website, delivery and tax. A bookings business has
 * services and availability in place of products and shipping.
 */
export const ONBOARDING_TASK_ORDER: OnboardingTaskKey[] = [
  "products_added",
  "services_added",
  "availability_set",
  "payment_setup",
  "online_store_customization",
  "shipping_setup",
  "tax_review",
];

/** The first task still to do, in that order; null when none is. A task
 * the backend didn't send doesn't apply to this business. */
export function nextOnboardingTask(
  onboarding: OnboardingChecklist,
): OnboardingTaskKey | null {
  return ONBOARDING_TASK_ORDER.find((key) => onboarding[key] === false) ?? null;
}
