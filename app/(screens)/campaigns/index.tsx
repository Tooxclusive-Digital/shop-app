import { CampaignsScreen } from "@/features/campaigns/ui/campaigns-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";

export default function CampaignsRoute() {
  return (
    <PlanScreenGate feature="emailCampaigns" featureName="Marketing Campaigns">
      <CampaignsScreen />
    </PlanScreenGate>
  );
}
