import { View, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { Toggle } from "@/shared/ui/toggle";
import { Colors } from "@/shared/constants/colors";
import { useMySubscription } from "@/features/subscriptions/hooks/use-my-subscription";
import {
  useGetCompanySettingBoolean,
  useSetCompanySettingBoolean,
} from "@/shared/hooks/use-company-setting";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

// Must match backend's INVOICING_ENABLED_SETTING_KEY
// (src/domains/billing/invoice/invoicing-enabled.ts).
const INVOICING_ENABLED_KEY = "billing.invoicing_enabled";

// General settings hub for the Orders/sales side of the app — reached via
// a "Settings" row in ManageSalesSheet, mirroring BookingIntegrationsScreen
// for the Bookings tab. Invoicing is the first setting here; more sales
// settings can land as their own cards without needing a new screen/route.
export function SalesSettingsScreen() {
  const contentWidth = useContentWidth();
  const { data: subscription } = useMySubscription();
  const isEnterprise = subscription?.plan?.name === "Enterprise";

  const { data: invoicingEnabled = false, isLoading } =
    useGetCompanySettingBoolean(INVOICING_ENABLED_KEY);
  const setInvoicingEnabled = useSetCompanySettingBoolean(
    INVOICING_ENABLED_KEY,
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Sales Settings" />

        <KeyboardAwareScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {isEnterprise ? (
            <View style={styles.card}>
              <Text style={styles.hint}>
                Invoicing is always on for your plan.
              </Text>
            </View>
          ) : (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.cardIconWrap}>
                  <Feather
                    name="file-text"
                    size={26}
                    color={Colors.primary}
                  />
                </View>

                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>Enable invoicing</Text>
                  <Text style={styles.cardDescription}>
                    Off: order payments just get "Record payment", no
                    invoice issued to the customer. On: a real invoice is
                    generated for every order payment.
                  </Text>
                </View>

                <Toggle
                  value={invoicingEnabled}
                  onValueChange={(v) => setInvoicingEnabled.mutate(v)}
                  disabled={isLoading || setInvoicingEnabled.isPending}
                />
              </View>
            </View>
          )}

          <View style={{ height: 40 }} />
        </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 8 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  cardIconWrap: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: { flex: 1, gap: 3 },
  cardName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  cardDescription: { fontSize: 12, color: Colors.placeholder, lineHeight: 16 },
  hint: { fontSize: 13, color: Colors.placeholder },
});
