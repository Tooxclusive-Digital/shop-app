import { useLocalSearchParams } from "expo-router";
import { EditCustomerAddressScreen } from "@/features/customers/ui/edit-customer-address-screen";

export default function EditCustomerAddressPage() {
  const { id, addressId } = useLocalSearchParams<{
    id: string;
    addressId?: string;
  }>();
  return <EditCustomerAddressScreen customerId={id} addressId={addressId} />;
}
