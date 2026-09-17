import { useLocalSearchParams } from "expo-router";
import { BankAccountFormScreen } from "@/features/settings/bank-accounts/ui/bank-account-form-screen";

export default function EditBankAccountRoute() {
  const { accountId } = useLocalSearchParams<{ accountId: string }>();
  return <BankAccountFormScreen accountId={accountId} />;
}
