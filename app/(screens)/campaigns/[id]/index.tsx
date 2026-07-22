import { useLocalSearchParams } from "expo-router";
import { CampaignDetailScreen } from "@/features/campaigns/ui/campaign-detail-screen";

export default function CampaignDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CampaignDetailScreen id={id} />;
}
