import { useLocalSearchParams } from "expo-router";
import { EditProductScreen } from "@/features/products/ui/edit-product-screen";
export default function EditProductRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditProductScreen productId={id} />;
}
