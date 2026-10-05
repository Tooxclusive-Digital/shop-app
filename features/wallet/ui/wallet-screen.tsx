import { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { DropdownButton } from "@/shared/ui/dropdown-button";
import {
  RANGE_LABEL,
  RANGE_OPTIONS,
  rangeFor,
  type RangeDays,
} from "../config/wallet-range";
import { useWalletOverview } from "../hooks/use-wallet";
import { PayoutAccountCard } from "./payout-account-card";
import { LocalPayouts } from "./local-payouts";
import { InternationalWallet } from "./international-wallet";

type Tab = "local" | "international";

const TABS: { label: string; value: Tab }[] = [
  { label: "Local", value: "local" },
  { label: "International", value: "international" },
];

// One line under the tabs saying who pays and when, since the two tabs are
// paid by different people on different schedules.
const TAB_NOTE: Record<Tab, string> = {
  local:
    "Card and bank-transfer sales. Paystack pays you, usually the next business day.",
  international:
    "Shoppers abroad who paid in their own currency. SalesCenta pays you your price, less 1%, on Mondays after a 14-day hold.",
};

/**
 * Money on its way to the merchant's bank, in one place, as on admin's
 * Wallet page: Local (Paystack's payouts) and International (SalesCenta's
 * wallet), one date range for both, and the payout account they pay into.
 */
function WalletScreenInner() {
  const contentWidth = useContentWidth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("local");
  const [rangeDays, setRangeDays] = useState<RangeDays>("90");
  const [refreshing, setRefreshing] = useState(false);

  const range = useMemo(() => rangeFor(rangeDays), [rangeDays]);
  const rangeLabel = RANGE_LABEL[rangeDays];
  const walletQuery = useWalletOverview(range);

  const accountCard = (
    <PayoutAccountCard
      account={walletQuery.data?.payoutAccount}
      loading={walletQuery.isLoading}
    />
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries({ queryKey: ["wallet"] });
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.column, contentWidth]}>
        <WashHeader
          title="Wallet"
          right={
            <DropdownButton
              label="Date range"
              value={rangeDays}
              options={RANGE_OPTIONS}
              onChange={setRangeDays}
            />
          }
        />

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
        >
          <View style={styles.intro}>
            <SegmentedTabs tabs={TABS} value={tab} onChange={setTab} />
            <Text style={styles.note}>{TAB_NOTE[tab]}</Text>
          </View>

          {tab === "local" ? (
            <LocalPayouts
              range={range}
              rangeLabel={rangeLabel}
              accountCard={accountCard}
            />
          ) : (
            <InternationalWallet
              wallet={walletQuery.data}
              isLoading={walletQuery.isLoading}
              error={walletQuery.error}
              onRetry={() => walletQuery.refetch()}
              rangeLabel={rangeLabel}
              accountCard={accountCard}
            />
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

export function WalletScreen() {
  return (
    <PermissionScreenGate anyOf={["billing.payments.read"]} name="Wallet">
      <WalletScreenInner />
    </PermissionScreenGate>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  content: { paddingTop: 4, paddingBottom: 40, gap: 16 },
  intro: { paddingHorizontal: 16, gap: 10 },
  note: { fontSize: 13, color: Colors.foregroundMuted, lineHeight: 18 },
});
