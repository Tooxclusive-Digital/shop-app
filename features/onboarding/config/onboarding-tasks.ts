import type { OnboardingTaskKey } from "../types/onboarding.type";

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
