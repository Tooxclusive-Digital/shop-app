import { useLocalSearchParams } from "expo-router";
import { ConvertQuoteScreen } from "@/features/quotes/ui/convert-quote-screen";

export default function ConvertQuotePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ConvertQuoteScreen quoteId={id} />;
}
