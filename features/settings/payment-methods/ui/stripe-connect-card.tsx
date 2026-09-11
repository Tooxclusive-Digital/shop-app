import { View, Text, Image, Pressable, StyleSheet, Alert } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { PaymentMethodConfigDef } from "../config/payment-methods.config";
import {
  useStripeConnectStatus,
  useStartStripeOnboarding,
  useOpenStripeDashboard,
  useDisconnectStripe,
} from "../hooks/use-stripe-connect";
import { getPaymentMethodErrorMessage } from "../hooks/use-payment-methods";

/**
 * Stripe's card, which behaves unlike every other method on this screen.
 *
 * The others toggle on and open a credentials form. Stripe onboards through
 * Connect — the merchant authorises us inside Stripe's own hosted flow and
 * never handles API keys — so this renders a connect/manage/disconnect
 * lifecycle instead of a toggle plus settings sheet.
 *
 * Three states worth distinguishing, because "connected" alone is
 * misleading: not connected, connected but not yet able to take payments
 * (Stripe still wants documents, or is reviewing them), and live.
 */
export function StripeConnectCard({ def }: { def: PaymentMethodConfigDef }) {
  const { data: status, isLoading } = useStripeConnectStatus();
  const startOnboarding = useStartStripeOnboarding();
  const openDashboard = useOpenStripeDashboard();
  const disconnect = useDisconnectStripe();

  const connected = !!status?.connected;
  const ready = !!status?.readyForCheckout;
  const pending = connected && !ready;
  const busy =
    isLoading ||
    startOnboarding.isPending ||
    openDashboard.isPending ||
    disconnect.isPending;

  const handleConnect = async () => {
    try {
      await startOnboarding.mutateAsync();
    } catch (e: any) {
      Alert.alert("Stripe", getPaymentMethodErrorMessage(e));
    }
  };

  const handleDashboard = async () => {
    try {
      await openDashboard.mutateAsync();
    } catch (e: any) {
      Alert.alert("Stripe", getPaymentMethodErrorMessage(e));
    }
  };

  const handleDisconnect = () => {
    Alert.alert(
      "Disconnect Stripe?",
      "Card payments will stop immediately. Your Stripe account and its payout history stay intact, and you can reconnect at any time.",
      [
        { text: "Go back", style: "cancel" },
        {
          text: "Disconnect",
          style: "destructive",
          onPress: async () => {
            try {
              await disconnect.mutateAsync();
            } catch (e: any) {
              Alert.alert("Stripe", getPaymentMethodErrorMessage(e));
            }
          },
        },
      ],
    );
  };

  return (
    <View style={[styles.card, ready && styles.cardConnected]}>
      <View style={styles.cardTop}>
        <View style={styles.cardIconWrap}>
          {def.iconUrl ? (
            <Image
              source={{ uri: def.iconUrl }}
              style={styles.cardIconImage}
              resizeMode="contain"
            />
          ) : (
            <Feather name="dollar-sign" size={26} color={Colors.primary} />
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
                ready
                  ? styles.statusDotConnected
                  : pending
                    ? styles.statusDotPending
                    : styles.statusDotMuted,
              ]}
            />
            <Text style={styles.statusText}>
              {isLoading
                ? "Checking…"
                : ready
                  ? "Connected"
                  : pending
                    ? "Finishing setup"
                    : "Not connected"}
            </Text>
          </View>

          <Text style={styles.cardDescription} numberOfLines={2}>
            {pending
              ? "Stripe still needs a few details before you can take payments."
              : def.description}
          </Text>
        </View>
      </View>

      {/* What Stripe is actually waiting on. Without this a merchant sees
          "finishing setup" with no idea what to do next. */}
      {pending && !!status?.requirementsDue?.length && (
        <View style={styles.requirementsBox}>
          <Text style={styles.requirementsTitle}>Outstanding</Text>
          {status.requirementsDue.slice(0, 3).map((req) => (
            <Text key={req} style={styles.requirementItem}>
              • {humanizeRequirement(req)}
            </Text>
          ))}
          {status.requirementsDue.length > 3 && (
            <Text style={styles.requirementItem}>
              • and {status.requirementsDue.length - 3} more
            </Text>
          )}
        </View>
      )}

      <View style={styles.actionsRow}>
        {!connected && (
          <Pressable
            style={[styles.primaryBtn, busy && styles.btnDisabled]}
            onPress={handleConnect}
            disabled={busy}
          >
            <Feather name="link" size={14} color="#fff" />
            <Text style={styles.primaryBtnText}>
              {startOnboarding.isPending ? "Opening…" : "Connect Stripe"}
            </Text>
          </Pressable>
        )}

        {pending && (
          <Pressable
            style={[styles.primaryBtn, busy && styles.btnDisabled]}
            onPress={handleConnect}
            disabled={busy}
          >
            <Feather name="arrow-right" size={14} color="#fff" />
            <Text style={styles.primaryBtnText}>Finish setup</Text>
          </Pressable>
        )}

        {connected && (
          <>
            <Pressable
              style={[styles.secondaryBtn, busy && styles.btnDisabled]}
              onPress={handleDashboard}
              disabled={busy}
            >
              <Feather
                name="external-link"
                size={14}
                color={Colors.foreground}
              />
              <Text style={styles.secondaryBtnText}>Stripe dashboard</Text>
            </Pressable>

            <Pressable
              style={[styles.dangerBtn, busy && styles.btnDisabled]}
              onPress={handleDisconnect}
              disabled={busy}
            >
              <Text style={styles.dangerBtnText}>Disconnect</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

// Stripe's requirement keys are dotted machine strings
// ("individual.verification.document"). Merchants shouldn't have to read
// those, so flatten to something plain.
function humanizeRequirement(key: string) {
  const cleaned = key
    .replace(/^individual\./, "")
    .replace(/^business_profile\./, "")
    .replace(/^company\./, "")
    .replace(/_/g, " ")
    .replace(/\./g, " ");
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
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
  statusDotPending: { backgroundColor: "#d97706" },
  statusDotMuted: { backgroundColor: Colors.border },
  statusText: { fontSize: 12, color: Colors.foregroundMuted },
  cardDescription: {
    fontSize: 12,
    color: Colors.foregroundMuted,
    lineHeight: 17,
  },
  requirementsBox: {
    backgroundColor: Colors.muted,
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  requirementsTitle: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 2,
  },
  requirementItem: { fontSize: 12, color: Colors.foregroundMuted },
  actionsRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  primaryBtnText: { fontSize: 13, fontWeight: "600", color: "#fff" },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
  },
  dangerBtn: { paddingVertical: 10, paddingHorizontal: 10 },
  dangerBtnText: { fontSize: 13, fontWeight: "600", color: Colors.error },
  btnDisabled: { opacity: 0.5 },
});
