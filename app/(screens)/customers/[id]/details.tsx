import { useLocalSearchParams } from "expo-router";
import { EditCustomerDetailsScreen } from "@/features/customers/ui/edit-customer-details-screen";

export default function EditCustomerDetailsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditCustomerDetailsScreen customerId={id} />;
}
