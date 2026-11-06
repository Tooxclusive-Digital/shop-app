import { useLocalSearchParams } from "expo-router";
import { StartReturnScreen } from "@/features/orders/ui/start-return-screen";

export default function StartReturnPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <StartReturnScreen orderId={id} />;
}
