import { useLocalSearchParams } from "expo-router";
import { LocationFormScreen } from "@/features/inventory/locations/ui/location-form-screen";

export default function EditLocationRoute() {
  const { locationId } = useLocalSearchParams<{ locationId: string }>();
  return <LocationFormScreen locationId={locationId} />;
}
