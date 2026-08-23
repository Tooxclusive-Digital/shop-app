import { LockoutPlansScreen } from "./lockout-plans-screen";

// Dedicated destination for a merchant whose 14-day trial ran out and
// was never converted — mirrors admin's /trial-ended.
export function TrialEndedScreen() {
  return (
    <LockoutPlansScreen
      headerTitle="Trial ended"
      icon="clock"
      title="Your trial has ended"
      subtitle="Your 14-day free trial is over. Choose a plan below to keep using SalesCenta."
    />
  );
}
