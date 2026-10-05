import { useLocalSearchParams } from "expo-router";
import { ProcessReturnScreen } from "@/features/orders/ui/process-return-screen";

export default function ProcessReturnPage() {
  const { returnId } = useLocalSearchParams<{ returnId: string }>();
  return <ProcessReturnScreen returnId={returnId} />;
}
