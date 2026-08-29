import { AuditLogsScreen } from "@/features/settings/audit/ui/audit-logs-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";

// staffActivityLogs is Enterprise-only (plan-features.map.ts) — was
// previously gated only by the audit.logs.read permission, so any
// self-serve merchant with that permission could reach this screen.
// Backend/admin have the same gap; this fixes mobile only for now.
export default function AuditRoute() {
  return (
    <PlanScreenGate feature="staffActivityLogs" featureName="Activity Log">
      <AuditLogsScreen />
    </PlanScreenGate>
  );
}
