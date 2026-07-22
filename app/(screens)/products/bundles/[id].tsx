import { useLocalSearchParams } from "expo-router";
import { BundleFormScreen } from "@/features/products/bundles/ui/bundle-form-screen";

export default function EditBundleRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <BundleFormScreen mode="edit" bundleId={id} />;
}
