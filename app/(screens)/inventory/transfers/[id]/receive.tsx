import { useLocalSearchParams } from "expo-router";
import { TransferStepScreen } from "@/features/inventory/transfers/ui/transfer-step-screen";

export default function TransferReceivePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TransferStepScreen transferId={id} step="receive" />;
}
