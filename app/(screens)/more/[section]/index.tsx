import { useLocalSearchParams } from "expo-router";
import { MoreSectionScreen } from "@/features/more/ui/more-section-screen";

export default function MoreSectionRoute() {
  const { section } = useLocalSearchParams<{ section: string }>();
  return <MoreSectionScreen slug={section} />;
}
