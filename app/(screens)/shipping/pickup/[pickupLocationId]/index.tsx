import { useLocalSearchParams } from "expo-router";
import { PickupLocationFormScreen } from "@/features/shipping/pickup/ui/pickup-location-form-screen";

export default function EditPickupLocationRoute() {
  const { pickupLocationId } = useLocalSearchParams<{
    pickupLocationId: string;
  }>();
  return <PickupLocationFormScreen pickupLocationId={pickupLocationId} />;
}
