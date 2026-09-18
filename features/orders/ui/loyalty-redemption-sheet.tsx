import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import {
  useGetCustomerLoyaltyBalance,
  useRedeemLoyaltyPoints,
} from "@/features/loyalty/hooks/use-loyalty";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  customerId: string;
  currency?: string;
};

export function LoyaltyRedemptionSheet({
  open,
  onClose,
  orderId,
  customerId,
  currency,
}: Props) {
  const { money } = useFormatMoney();
  const { data: balance } = useGetCustomerLoyaltyBalance(customerId);
  const { mutate: redeem, isPending, reset } = useRedeemLoyaltyPoints();

  const [points, setPoints] = useState("");
  const [error, setError] = useState<string | null>(null);

  const pointsNum = parseInt(points, 10) || 0;
  // valueMajor is already in ₦, so discountMajor is directly in ₦
  const discountMajor = balance
    ? (pointsNum * balance.valueMajor) / Math.max(balance.points, 1)
    : 0;

  const handleOpen = () => {
    setPoints("");
    setError(null);
    reset();
  };

  const handleSubmit = () => {
    if (!pointsNum || pointsNum <= 0) {
      setError("Enter a valid number of points");
      return;
    }
    if (balance && pointsNum > balance.points) {
      setError(`Only ${balance.points} pts available`);
      return;
    }
    setError(null);
    redeem(
      { customerId, orderId, points: pointsNum },
      {
        onSuccess: onClose,
        onError: (e: any) =>
          setError(getApiErrorMessage(e) ?? "Could not apply loyalty discount — please try again."),
      },
    );
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      onShow={handleOpen}
      keyboardAvoiding
      padded={false}
      showHandle={true}
    >
<View style={styles.header}>
          <Text style={styles.title}>Apply loyalty discount</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.foregroundMuted} />
          </Pressable>
        </View>

        <View style={styles.body}>
          <View style={styles.balanceCard}>
            <View style={styles.balanceIcon}>
              <Feather name="gift" size={16} color={Colors.primary} />
            </View>
            <View>
              <Text style={styles.balancePts}>
                {(balance?.points ?? 0).toLocaleString()} pts available
              </Text>
              <Text style={styles.balanceValue}>
                ≈ {money(balance?.valueMajor ?? 0, currency)}
              </Text>
            </View>
          </View>

          <Text style={styles.label}>Points to redeem</Text>
          <TextInput
            style={styles.input}
            value={points}
            onChangeText={(v) => {
              setPoints(v);
              setError(null);
            }}
            keyboardType="number-pad"
            placeholder={`1 – ${balance?.points ?? 0}`}
            placeholderTextColor={Colors.placeholder}
          />

          {pointsNum > 0 && discountMajor > 0 && (
            <View style={styles.previewRow}>
              <Feather
                name="check-circle"
                size={14}
                color={Colors.primary}
              />
              <Text style={styles.previewText}>
                {pointsNum} pts ={" "}
                {money(discountMajor, currency)} off this order
              </Text>
            </View>
          )}

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button onPress={handleSubmit} loading={isPending}>
            Apply discount
          </Button>
        </View>
      </SheetModal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 20, gap: 14 },

  balanceCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
  },
  balanceIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  balancePts: { fontSize: 15, fontWeight: "600", color: Colors.primary },
  balanceValue: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 1 },

  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 16,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },

  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  previewText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "600",
  },

  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: Colors.error },
});
