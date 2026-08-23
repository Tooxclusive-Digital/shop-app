import { LockoutPlansScreen } from "./lockout-plans-screen";

// Dedicated destination for a company whose self-serve (Starter/Growth/
// Pro) subscription lapsed past its grace period — Enterprise stays on
// /billing instead (manually billed, no self-serve plan picker applies).
export function SubscriptionLapsedScreen() {
  return (
    <LockoutPlansScreen
      headerTitle="Subscription expired"
      icon="alert-triangle"
      title="Your subscription has expired"
      subtitle="Renew below to restore access to your dashboard."
    />
  );
}
