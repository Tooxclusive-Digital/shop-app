export type OnboardingTaskKey =
  | "payment_setup"
  | "online_store_customization"
  | "shipping_setup"
  | "products_added"
  | "tax_review"
  // Bookings merchants get these two in place of products_added and
  // shipping_setup — the backend returns one pair or the other, never
  // both, so the checklist can always reach 100%.
  | "services_added"
  | "availability_set";

/** Partial: which keys come back depends on the kind of business. */
export type OnboardingChecklist = Partial<Record<OnboardingTaskKey, boolean>>;
