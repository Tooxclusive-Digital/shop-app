import { useLocalSearchParams } from "expo-router";
import { CollectionFormScreen } from "@/features/collections/ui/collection-form-screen";

export default function EditCollectionRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CollectionFormScreen collectionId={id} />;
}
