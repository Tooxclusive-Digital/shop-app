export type OnboardingTaskKey =
  | "payment_setup"
  | "online_store_customization"
  | "shipping_setup"
  | "products_added"
  | "tax_review";

export type OnboardingChecklist = Partial<Record<OnboardingTaskKey, boolean>>;
