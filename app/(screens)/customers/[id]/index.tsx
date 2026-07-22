import { useLocalSearchParams } from "expo-router";
import { CustomerDetailScreen } from "@/features/customers/ui/customer-detail-screen";

export default function CustomerDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CustomerDetailScreen customerId={id} />;
}
