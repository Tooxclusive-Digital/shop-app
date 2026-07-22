import { useLocalSearchParams } from "expo-router";
import { CampaignBuilderScreen } from "@/features/campaigns/ui/campaign-builder-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";

export default function EditCampaignRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <PlanScreenGate feature="emailCampaigns" featureName="Marketing Campaigns">
      <CampaignBuilderScreen id={id} />
    </PlanScreenGate>
  );
}
