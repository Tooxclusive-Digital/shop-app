import { useLocalSearchParams } from "expo-router";
import { ShippingOptionFormScreen } from "@/features/shipping/options/ui/shipping-option-form-screen";

export default function ShippingOptionPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ShippingOptionFormScreen optionId={id} />;
}
