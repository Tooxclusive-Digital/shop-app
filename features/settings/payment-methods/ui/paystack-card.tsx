import { useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  Platform,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { Colors } from "@/shared/constants/colors";
import { Toggle } from "@/shared/ui/toggle";
import type { PaymentMethodConfigDef } from "../config/payment-methods.config";
import type { StorePaymentMethodRow } from "../types/payment-method.type";
import { usePaystackSubaccountStatus } from "../hooks/use-paystack-subaccount";
import { PayoutAccountSheet } from "./payout-account-sheet";

/**
 * Paystack's card.
 *
 * Enterprise merchants keep their own Paystack account and paste their own
 * keys, so they get the ordinary credentials card with its settings form.
 *
 * Everyone else settles through our integration, where the only thing to
 * configure is which bank account receives the money — and that is a bank
 * account, managed on the bank accounts screen. So their card carries a
 * toggle and a payout picker, not a second form asking for bank details
 * they have already given us.
 */
export function PaystackCard({
  def,
  row,
  onToggle,
  onOpenSettings,
  toggling,
  canWrite,
  renderKeysCard,
}: {
  def: PaymentMethodConfigDef;
  row?: StorePaymentMethodRow;
  onToggle: (value: boolean) => void;
  onOpenSettings: () => void;
  toggling?: boolean;
  canWrite: boolean;
  /** The ordinary credentials card, rendered for Enterprise. */
  renderKeysCard: () => React.ReactNode;
}) {
  const { data: status, isLoading } = usePaystackSubaccountStatus();
  const [sheetOpen, setSheetOpen] = useState(false);

  // Until the model is known, show the keys card — it's the pre-existing
  // behaviour, so a slow status call degrades to what merchants saw before
  // rather than to a blank space.
  if (isLoading || !status) return <>{renderKeysCard()}</>;
  if (status.model !== "subaccount") return <>{renderKeysCard()}</>;

  const isEnabled = row?.isEnabled ?? false;

  // Turning Paystack on without a working payout account does nothing —
  // checkout filters card payments out entirely — so the toggle is blocked
  // rather than letting a merchant switch it on and wonder why cards never
  // appear.
  const canToggle = canWrite && (isEnabled || status.connected);

  const handleToggle = (value: boolean) => {
    if (value && !status.connected) {
      Alert.alert(
        "Choose a payout account first",
        "Paystack needs somewhere to pay you before card payments can be switched on.",
      );
      return;
    }
    onToggle(value);
  };

  return (
    <View style={[styles.card, status.connected && styles.cardConnected]}>
      <View style={styles.cardTop}>
        <View style={styles.cardIconWrap}>
          {def.iconUrl ? (
            <Image
              source={{ uri: def.iconUrl }}
              style={styles.cardIconImage}
              resizeMode="contain"
            />
          ) : (
            <Feather name="credit-card" size={26} color={Colors.primary} />
          )}
        </View>

        <View style={styles.cardInfo}>
          <Text style={styles.cardName} numberOfLines={1}>
            {def.label}
          </Text>

          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                status.connected
                  ? styles.statusDotConnected
                  : styles.statusDotMuted,
              ]}
            />
            <Text style={styles.statusText}>
              {status.connected ? "Ready" : "Needs a payout account"}
            </Text>
          </View>

          {/* The fee reads as part of what the method is rather than a
              separate notice — it comes out of every sale, and finding out
              from a settlement figure is a fair complaint. Paystack's own
              fee is named too, since it is theirs as well and would
              otherwise look like ours. */}
          <Text style={styles.cardDescription}>
            {status.percentageCharge != null
              ? `Accept card and bank payments. We charge ${status.percentageCharge}% per sale, and Paystack's fee is charged separately.`
              : def.description}
          </Text>
        </View>

        <Toggle
          value={isEnabled}
          onValueChange={handleToggle}
          disabled={toggling || !canToggle}
          thumbColor={
            Platform.OS === "android"
              ? isEnabled
                ? Colors.primary
                : "#f4f3f4"
              : undefined
          }
          ios_backgroundColor={Colors.border}
        />
      </View>

      {/* Paystack holds the first payout until it verifies the account,
          while charges keep succeeding — the one thing that will otherwise
          generate support tickets. */}
      {status.connected && status.payoutHoldLikely && (
        <View style={styles.noticeBox}>
          <Feather name="clock" size={13} color="#b45309" />
          <Text style={styles.noticeText}>
            Paystack checks new settlement accounts before releasing the first
            payout, so your first transfer may take longer than usual.
            Payments still come through meanwhile.
          </Text>
        </View>
      )}

      <View style={styles.actionsRow}>
        <Pressable
          style={styles.settingsBtn}
          onPress={() => setSheetOpen(true)}
          disabled={!canWrite}
        >
          <Feather name="credit-card" size={14} color={Colors.foreground} />
          <Text style={styles.settingsBtnText}>
            {status.payoutAccountId ? "Change payout account" : "Choose payout account"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push("/(screens)/bank-accounts" as never)}
          hitSlop={8}
        >
          <Text style={styles.linkText}>Bank accounts</Text>
        </Pressable>
      </View>

      <PayoutAccountSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        currentAccountId={status.payoutAccountId}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 12,
  },
  cardConnected: { borderColor: Colors.primary },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  cardIconImage: { width: 30, height: 30 },
  cardInfo: { flex: 1, gap: 3 },
  cardName: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusDotConnected: { backgroundColor: "#16a34a" },
  statusDotMuted: { backgroundColor: Colors.border },
  statusText: { fontSize: 12, color: Colors.foregroundMuted },
  cardDescription: {
    fontSize: 12,
    color: Colors.foregroundMuted,
    lineHeight: 17,
  },
  noticeBox: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#fef3c7",
    borderRadius: 10,
    padding: 10,
  },
  noticeText: { flex: 1, fontSize: 11, color: "#b45309", lineHeight: 16 },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  settingsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  settingsBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
  },
  linkText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
});
