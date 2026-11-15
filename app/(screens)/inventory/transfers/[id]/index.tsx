import { useLocalSearchParams } from "expo-router";
import { TransferDetailScreen } from "@/features/inventory/transfers/ui/transfer-detail-screen";

export default function TransferDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TransferDetailScreen transferId={id} />;
}
