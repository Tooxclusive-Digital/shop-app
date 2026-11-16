import { useLocalSearchParams } from "expo-router";
import { StoreCreditScreen } from "@/features/customers/store-credit/store-credit-screen";

export default function StoreCreditPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <StoreCreditScreen customerId={id} />;
}
