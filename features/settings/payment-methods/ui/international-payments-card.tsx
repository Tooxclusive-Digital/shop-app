import { View, Text, Image, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useStoreDetails } from "@/features/settings/store/hooks/use-store-settings";
import { offeredCurrencies } from "@/features/settings/store/config/store-settings.config";
import type { PaymentMethodConfigDef } from "../config/payment-methods.config";

/**
 * International card payments, taken by SalesCenta on its own Stripe
 * account with SalesCenta as the seller. Nothing for the merchant to
 * connect: it's on when the store offers shoppers another currency, chosen
 * in Store Settings. Mirrors admin's InternationalPaymentsCard.
 */
export function InternationalPaymentsCard({
  def,
}: {
  def: PaymentMethodConfigDef;
}) {
  const { activeStoreId } = useStoreScope();
  const { data: store, isLoading } = useStoreDetails(activeStoreId);
  const currencies = store
    ? offeredCurrencies(store.defaultCurrency, store.supportedCurrencies)
    : [];
  const on = currencies.length > 0;

  return (
    <View style={[styles.card, on && styles.cardOn]}>
      <View style={styles.top}>
        <View style={styles.iconWrap}>
          {def.iconUrl ? (
            <Image
              source={{ uri: def.iconUrl }}
              style={styles.icon}
              resizeMode="contain"
            />
          ) : (
            <Feather name={def.icon as any} size={24} color={Colors.primary} />
          )}
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{def.label}</Text>
          <View style={styles.statusRow}>
            <View style={[styles.dot, on ? styles.dotOn : styles.dotOff]} />
            <Text style={styles.status}>
              {isLoading ? "Checking…" : on ? "On" : "Off"}
            </Text>
          </View>
          {def.description ? (
            <Text style={styles.description}>{def.description}</Text>
          ) : null}
          {on ? (
            <Text style={styles.currencies}>
              Shoppers can pay in {currencies.join(", ")}.
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          style={styles.button}
          // Typed routes pick up the new screen on the next dev-server start.
          onPress={() => router.push("/(screens)/settings/store" as any)}
        >
          <Feather name="globe" size={14} color={Colors.foreground} />
          <Text style={styles.buttonText}>
            {on ? "Change currencies" : "Choose currencies"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

// Matches MethodCard in payment-methods-screen, so the three tabs read as
// one list.
const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  cardOn: { borderColor: Colors.success },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  icon: { width: 30, height: 30 },
  info: { flex: 1, minWidth: 0, gap: 4 },
  name: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  dotOn: { backgroundColor: Colors.success },
  dotOff: { backgroundColor: Colors.border },
  status: { fontSize: 11, fontWeight: "600", color: Colors.foregroundMuted },
  description: {
    fontSize: 12,
    color: Colors.placeholder,
    lineHeight: 17,
    marginTop: 2,
  },
  currencies: { fontSize: 12, color: Colors.foreground, marginTop: 2 },
  actions: {
    flexDirection: "row",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
  },
  buttonText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
});
