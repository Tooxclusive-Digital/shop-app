import { useLocalSearchParams } from "expo-router";
import { AdjustStoreCreditScreen } from "@/features/customers/store-credit/adjust-store-credit-screen";

export default function AdjustStoreCreditPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AdjustStoreCreditScreen customerId={id} />;
}
