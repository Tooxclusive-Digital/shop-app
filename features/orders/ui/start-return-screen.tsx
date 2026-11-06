import { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { useGetOrder } from "../hooks/use-orders";import { Button } from "@/shared/ui/button";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useRequestReturn } from "../hooks/use-returns";
import type { OrderItem } from "../types/order.type";

type ReturnableLine = OrderItem & { remaining: number };

type Props = {
  orderId: string;
  items: OrderItem[];
  currency?: string;
  /** Called once the return is requested. */
  onDone: () => void;
};

/**
 * Step 1 of a return (admin's StartReturnSheet): which lines are coming
 * back and how many, logged as 'requested'. What happens to each line —
 * restock, refund or exchange — is decided when the return is processed,
 * once the items are back in hand.
 */
/**
 * Start a return on its own page (it was a tall sheet): loads the order
 * and shows the form. Requesting the return goes back to the order.
 */
export function StartReturnScreen({ orderId }: { orderId: string }) {
  const contentWidth = useContentWidth();
  const { data: order, isLoading } = useGetOrder(orderId);
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <WashHeader title="Start a return" />
        {isLoading || !order ? (
          isLoading ? (
            <ActivityIndicator color={Colors.primary} style={styles.loading} />
          ) : (
            <Text style={styles.missing}>This order was removed.</Text>
          )
        ) : (
          <StartReturnForm
            orderId={order.id}
            items={order.items ?? []}
            currency={order.currency}
            onDone={() => router.back()}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

export function StartReturnForm({ orderId, items, currency, onDone }: Props) {
  const { money } = useFormatMoney();
  const requestReturn = useRequestReturn();

  const [selected, setSelected] = useState<
    Record<string, { quantity: number; reason: string }>
  >({});
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  // A unit already claimed by a return can't be claimed by another until
  // that one is declined or cancelled; custom lines aren't stock.
  const returnable: ReturnableLine[] = useMemo(
    () =>
      items
        .filter((it) => !it.isCustom)
        .map((it) => ({
          ...it,
          remaining:
            Number(it.quantity ?? 0) - Number(it.returnedQuantity ?? 0),
        }))
        .filter((it) => it.remaining > 0),
    [items],
  );

  const reset = () => {
    setSelected({});
    setReason("");
    setNote("");
    setError(null);
  };

  const close = () => {
    reset();
    onDone();
  };

  const toggle = (line: ReturnableLine) => {
    setError(null);
    setSelected((prev) => {
      if (prev[line.id]) {
        const next = { ...prev };
        delete next[line.id];
        return next;
      }
      return { ...prev, [line.id]: { quantity: 1, reason: "" } };
    });
  };

  const setQty = (lineId: string, qty: number, max: number) => {
    setSelected((prev) => {
      if (qty <= 0) {
        const next = { ...prev };
        delete next[lineId];
        return next;
      }
      return {
        ...prev,
        [lineId]: { ...prev[lineId], quantity: Math.min(qty, max) },
      };
    });
  };

  const setLineReason = (lineId: string, lineReason: string) =>
    setSelected((prev) => ({
      ...prev,
      [lineId]: { ...prev[lineId], reason: lineReason },
    }));

  const selectedIds = Object.keys(selected);
  const totalUnits = Object.values(selected).reduce(
    (sum, v) => sum + v.quantity,
    0,
  );

  const submit = () => {
    if (selectedIds.length === 0) {
      setError("Select at least one item to return");
      return;
    }
    if (!reason.trim()) {
      setError("A reason is required");
      return;
    }
    setError(null);
    requestReturn.mutate(
      {
        orderId,
        input: {
          items: selectedIds.map((orderItemId) => ({
            orderItemId,
            quantity: selected[orderItemId].quantity,
            reason: selected[orderItemId].reason.trim() || undefined,
          })),
          reason: reason.trim(),
          note: note.trim() || undefined,
        },
      },
      {
        onSuccess: close,
        onError: (err) => setError((err as Error).message),
      },
    );
  };

  return (
    <View style={styles.form}>
      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.intro}>
          Pick which items are coming back. You&apos;ll decide what happens to
          each (restock, refund or exchange) once you&apos;ve inspected them.
        </Text>
        {returnable.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="package" size={28} color={Colors.subtle} />
            <Text style={styles.emptyText}>
              Nothing on this order is returnable — every line has already been
              fully returned.
            </Text>
          </View>
        ) : (
          returnable.map((line) => {
            const pick = selected[line.id];
            const isSelected = !!pick;
            return (
              <View
                key={line.id}
                style={[styles.line, isSelected && styles.lineSelected]}
              >
                <View style={styles.lineTop}>
                  <Pressable
                    style={styles.lineToggle}
                    onPress={() => toggle(line)}
                    hitSlop={4}
                  >
                    <Feather
                      name={isSelected ? "check-square" : "square"}
                      size={20}
                      color={isSelected ? Colors.primary : Colors.placeholder}
                    />
                    <View style={styles.lineInfo}>
                      <Text style={styles.lineName} numberOfLines={1}>
                        {line.name}
                      </Text>
                      <Text style={styles.lineMeta} numberOfLines={1}>
                        {line.sku ? `${line.sku} · ` : ""}
                        {line.remaining} of {line.quantity} returnable ·{" "}
                        {money(line.unitPrice, currency)} each
                      </Text>
                    </View>
                  </Pressable>

                  {isSelected ? (
                    <View style={styles.stepper}>
                      <Pressable
                        style={styles.stepBtn}
                        onPress={() =>
                          setQty(line.id, pick.quantity - 1, line.remaining)
                        }
                      >
                        <Feather
                          name="minus"
                          size={14}
                          color={Colors.foreground}
                        />
                      </Pressable>
                      <Text style={styles.stepQty}>{pick.quantity}</Text>
                      <Pressable
                        testID={`return-qty-plus-${line.id}`}
                        style={[
                          styles.stepBtn,
                          pick.quantity >= line.remaining && styles.stepBtnOff,
                        ]}
                        disabled={pick.quantity >= line.remaining}
                        onPress={() =>
                          setQty(line.id, pick.quantity + 1, line.remaining)
                        }
                      >
                        <Feather
                          name="plus"
                          size={14}
                          color={Colors.foreground}
                        />
                      </Pressable>
                    </View>
                  ) : null}
                </View>

                {isSelected ? (
                  <TextInput
                    style={styles.lineReason}
                    value={pick.reason}
                    onChangeText={(t) => setLineReason(line.id, t)}
                    placeholder="Reason for this line (optional)"
                    placeholderTextColor={Colors.placeholder}
                  />
                ) : null}
              </View>
            );
          })
        )}

        {returnable.length > 0 ? (
          <>
            <Text style={styles.label}>Reason</Text>
            <TextInput
              style={styles.input}
              value={reason}
              onChangeText={(t) => {
                setReason(t);
                setError(null);
              }}
              placeholder="e.g. Customer changed their mind, wrong size…"
              placeholderTextColor={Colors.placeholder}
            />

            <Text style={styles.label}>
              Note <Text style={styles.optional}>(optional)</Text>
            </Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              value={note}
              onChangeText={setNote}
              placeholder="Anything else worth recording about this return"
              placeholderTextColor={Colors.placeholder}
              multiline
            />
          </>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {error ? (
          <Text style={styles.error}>{error}</Text>
        ) : selectedIds.length > 0 ? (
          <Text style={styles.summary}>
            {selectedIds.length} line{selectedIds.length === 1 ? "" : "s"} ·{" "}
            {totalUnits} unit{totalUnits === 1 ? "" : "s"}
          </Text>
        ) : null}
        <Button
          onPress={submit}
          loading={requestReturn.isPending}
          disabled={selectedIds.length === 0 || requestReturn.isPending}
        >
          Start return
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  form: { flex: 1 },
  loading: { marginTop: 40 },
  missing: {
    marginTop: 16,
    paddingHorizontal: 16,
    fontSize: 15,
    color: Colors.foregroundMuted,
  },
  intro: { fontSize: 14, lineHeight: 20, color: Colors.foregroundMuted },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  headerText: { flex: 1, gap: 4 },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  subtitle: { fontSize: 13, color: Colors.foregroundMuted, lineHeight: 18 },
  body: { padding: 16, gap: 10 },
  empty: { alignItems: "center", gap: 8, paddingVertical: 32 },
  emptyText: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    textAlign: "center",
    lineHeight: 18,
  },
  line: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    backgroundColor: Colors.muted,
  },
  lineSelected: { borderColor: Colors.primary, backgroundColor: Colors.card },
  lineTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  lineToggle: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  lineInfo: { flex: 1, gap: 2 },
  lineName: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  lineMeta: { fontSize: 12, color: Colors.placeholder },
  stepper: { flexDirection: "row", alignItems: "center", gap: 4 },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.card,
  },
  stepBtnOff: { opacity: 0.4 },
  stepQty: {
    width: 28,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  lineReason: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 38,
    fontSize: 13,
    color: Colors.foreground,
    backgroundColor: Colors.card,
  },
  label: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
  },
  optional: { fontWeight: "400", textTransform: "none", letterSpacing: 0 },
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
  multiline: { height: 80, paddingTop: 12, textAlignVertical: "top" },
  footer: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  error: { fontSize: 13, color: Colors.error },
  summary: { fontSize: 13, color: Colors.foregroundMuted },
});
