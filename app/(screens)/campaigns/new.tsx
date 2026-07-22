import { CampaignBuilderScreen } from "@/features/campaigns/ui/campaign-builder-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";

export default function NewCampaignRoute() {
  return (
    <PlanScreenGate feature="emailCampaigns" featureName="Marketing Campaigns">
      <CampaignBuilderScreen />
    </PlanScreenGate>
  );
}
