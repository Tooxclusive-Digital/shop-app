import { useLocalSearchParams } from "expo-router";
import { VariantEditScreen } from "@/features/products/ui/variant-edit-screen";

export default function VariantEditPage() {
  const { id, variantId } = useLocalSearchParams<{
    id: string;
    variantId: string;
  }>();
  return <VariantEditScreen productId={id} variantId={variantId} />;
}
