import { useLocalSearchParams } from "expo-router";
import { ProductSpecsScreen } from "@/features/products/ui/product-specs-screen";
export default function ProductSpecsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProductSpecsScreen productId={id} />;
}
