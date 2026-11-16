import { NewTransferScreen } from "@/features/inventory/transfers/ui/new-transfer-screen";

/** A Sales Lead asking for stock for a location they work at. */
export default function RequestStockPage() {
  return <NewTransferScreen mode="request" />;
}
