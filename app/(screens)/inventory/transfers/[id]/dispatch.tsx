import { useLocalSearchParams } from "expo-router";
import { TransferStepScreen } from "@/features/inventory/transfers/ui/transfer-step-screen";

export default function TransferDispatchPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TransferStepScreen transferId={id} step="dispatch" />;
}
