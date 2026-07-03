import { useLocalSearchParams } from "expo-router";
import { ProductVariantsScreen } from "@/features/products/ui/product-variants-screen";
export default function ProductVariantsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProductVariantsScreen productId={id} />;
}
