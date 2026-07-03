import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type {
  CreditBundle,
  CompanySubscription,
} from "../types/subscriptions.types";

type Props = {
  subscription: CompanySubscription | null | undefined;
  bundles: CreditBundle[];
  buying: boolean;
  onToggleBuy: () => void;
  onBuy: (credits: number) => void;
  isPending: boolean;
};

export function CreditsSection({
  subscription,
  bundles,
  buying,
  onToggleBuy,
  onBuy,
  isPending,
}: Props) {
  return (
    <>
      <View style={styles.creditsCard}>
        <View style={styles.creditsLeft}>
          <View style={styles.creditsIconWrap}>
            <Ionicons name="flash" size={20} color={Colors.primary} />
          </View>
          <View>
            <Text style={styles.creditsBalance}>
              {subscription?.plan?.monthlyCredits?.toLocaleString() ?? "0"}
            </Text>
            <Text style={styles.creditsLabel}>credits / month</Text>
          </View>
        </View>
        <Pressable
          style={({ pressed }) => [styles.buyBtn, pressed && { opacity: 0.8 }]}
          onPress={onToggleBuy}
        >
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={styles.buyBtnText}>Top up</Text>
        </Pressable>
      </View>

      {buying && (
        <View style={styles.bundlesWrap}>
          <View style={styles.bundlesHeader}>
            <Text style={styles.bundlesTitle}>Buy credits</Text>
            <Pressable onPress={onToggleBuy} hitSlop={8}>
              <Ionicons name="close" size={20} color={Colors.placeholder} />
            </Pressable>
          </View>
          <Text style={styles.bundlesSubtext}>1 credit = 1 email or 1 SMS</Text>
          <View style={styles.bundlesGrid}>
            {bundles.map((bundle) => (
              <Pressable
                key={bundle.credits}
                style={({ pressed }) => [
                  styles.bundleCard,
                  pressed && { opacity: 0.8 },
                  isPending && { opacity: 0.5 },
                ]}
                onPress={() => onBuy(bundle.credits)}
                disabled={isPending}
              >
                <Ionicons
                  name="flash-outline"
                  size={16}
                  color={Colors.primary}
                />
                <Text style={styles.bundleLabel}>{bundle.label}</Text>
                <Text style={styles.bundlePrice}>
                  ₦{bundle.amountNGN.toLocaleString()}
                </Text>
                <Text style={styles.bundlePerCredit}>
                  ₦{(bundle.amountNGN / bundle.credits).toFixed(2)}/credit
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  creditsCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  creditsLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  creditsIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  creditsBalance: { fontSize: 20, fontWeight: "700", color: Colors.foreground },
  creditsLabel: { fontSize: 12, color: Colors.placeholder },
  buyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  buyBtnText: { fontSize: 13, fontWeight: "600", color: "#fff" },
  bundlesWrap: {
    marginTop: 12,
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    gap: 12,
  },
  bundlesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bundlesTitle: { fontSize: 15, fontWeight: "700", color: Colors.foreground },
  bundlesSubtext: { fontSize: 12, color: Colors.placeholder, marginTop: -4 },
  bundlesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bundleCard: {
    width: "48%",
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 4,
  },
  bundleLabel: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  bundlePrice: { fontSize: 16, fontWeight: "700", color: Colors.primary },
  bundlePerCredit: { fontSize: 11, color: Colors.placeholder },
});
