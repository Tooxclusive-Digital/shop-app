import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
  ScrollView,
  Alert,
  TextInput,
} from "react-native";
import { useCallback, useState } from "react";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { format, parseISO, isValid } from "date-fns";
import { formatMoneyNGN } from "@/shared/utils/format-naira";
import { SkeletonAbandonedCartRow, SkeletonList } from "@/shared/ui/skeleton";
import { useGetAbandonedCarts, useSendCartRecovery } from "../hooks/use-abandoned-carts";
import { AbandonedCartRow } from "./abandoned-cart-row";
import type { AbandonedCart } from "../types/abandoned-cart.type";
import { EmptyState } from "@/shared/ui/empty-state";
import RollingIllustration from "@/assets/illustrations/rolling.svg";

function fmt(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = parseISO(iso);
  return isValid(d) ? format(d, "MMM d, yyyy · HH:mm") : "—";
}

function CartDetailModal({
  cart,
  onClose,
  onSendRecovery,
  isSending,
}: {
  cart: AbandonedCart | null;
  onClose: () => void;
  onSendRecovery: (cartId: string) => void;
  isSending: boolean;
}) {
  const insets = useSafeAreaInsets();
  if (!cart) return null;

  const name = [cart.customerFirstName, cart.customerLastName]
    .filter(Boolean)
    .join(" ");

  return (
    <SheetModal
      visible={!!cart}
      onClose={onClose}
      padded={false}
      sheetStyle={{ maxHeight: "65%", paddingBottom: insets.bottom + 16 }}
    >
        <View style={styles.sheetHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sheetTitle} numberOfLines={1}>
              {name || cart.customerEmail || "Guest cart"}
            </Text>
            {name && cart.customerEmail ? (
              <Text style={styles.sheetSub} numberOfLines={1}>
                {cart.customerEmail}
              </Text>
            ) : null}
          </View>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <ScrollView style={styles.sheetBody} showsVerticalScrollIndicator={false}>
          <View style={styles.grid}>
            <View style={styles.gridCell}>
              <Text style={styles.gridLabel}>Abandoned</Text>
              <Text style={styles.gridValue}>{fmt(cart.abandonedAt)}</Text>
            </View>
            <View style={styles.gridCell}>
              <Text style={styles.gridLabel}>Recovery email</Text>
              <Text style={styles.gridValue}>
                {cart.recoverySentAt ? fmt(cart.recoverySentAt) : "Not sent"}
              </Text>
            </View>
            <View style={styles.gridCell}>
              <Text style={styles.gridLabel}>Cart total</Text>
              <Text style={styles.gridValue}>
                {formatMoneyNGN(Number(cart.total ?? 0), cart.currency ?? "NGN")}
              </Text>
            </View>
            <View style={styles.gridCell}>
              <Text style={styles.gridLabel}>Items</Text>
              <Text style={styles.gridValue}>{cart.itemCount}</Text>
            </View>
            {cart.storeName ? (
              <View style={styles.gridCell}>
                <Text style={styles.gridLabel}>Store</Text>
                <Text style={styles.gridValue}>{cart.storeName}</Text>
              </View>
            ) : null}
          </View>

          {cart.customerEmail ? (
            <Pressable
              style={[styles.sendBtn, isSending && styles.sendBtnDisabled]}
              onPress={() => !isSending && onSendRecovery(cart.id)}
            >
              <Text style={styles.sendBtnText}>
                {isSending
                  ? "Sending…"
                  : cart.recoverySentAt
                    ? "Resend recovery email"
                    : "Send recovery email"}
              </Text>
            </Pressable>
          ) : (
            <Text style={styles.noEmail}>
              No customer email — cannot send recovery email.
            </Text>
          )}
        </ScrollView>
    </SheetModal>
  );
}

function AbandonedCartsScreenInner() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const tabBarHeight = useTabBarHeight();
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<AbandonedCart | null>(null);
  const [search, setSearch] = useState("");

  const { data, isLoading, refetch } = useGetAbandonedCarts({
    storeId: activeStoreId,
    limit: 100,
    offset: 0,
  });

  const { mutate: sendRecovery, isPending: isSending } = useSendCartRecovery();

  const carts = (data ?? []).filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.customerEmail?.toLowerCase().includes(q) ||
      c.customerFirstName?.toLowerCase().includes(q) ||
      c.customerLastName?.toLowerCase().includes(q)
    );
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleSendRecovery = (cartId: string) => {
    const cart = carts.find((c) => c.id === cartId);
    if (!cart?.customerEmail) return;
    Alert.alert(
      cart.recoverySentAt ? "Resend recovery email?" : "Send recovery email?",
      `Send to ${cart.customerEmail}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send",
          onPress: () =>
            sendRecovery(cartId, {
              onSuccess: () => {
                refetch();
                setSelected((prev) =>
                  prev?.id === cartId ? { ...prev, recoverySentAt: new Date().toISOString() } : prev,
                );
              },
            }),
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Abandoned Carts" />

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name or email..."
              placeholderTextColor={Colors.placeholder}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <Feather name="x-circle" size={16} color={Colors.placeholder} />
              </Pressable>
            )}
          </View>
        </View>

        {isLoading ? (
          <SkeletonList count={8} RowComponent={SkeletonAbandonedCartRow} />
        ) : (
          <FlatList
            data={carts}
            keyExtractor={(c) => c.id}
            renderItem={({ item }) => (
              <RowCard>
                <AbandonedCartRow
                  cart={item}
                  onPress={() => setSelected(item)}
                />
              </RowCard>
            )}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: tabBarHeight + 16 },
            ]}
            ListEmptyComponent={
              <EmptyState
                illustration={RollingIllustration}
                title="No abandoned carts"
                description="Carts idle for over 1 hour will appear here."
              />
            }
          />
        )}

        <CartDetailModal
          cart={selected}
          onClose={() => setSelected(null)}
          onSendRecovery={handleSendRecovery}
          isSending={isSending}
        />
      </View>
        </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  searchRow: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  listContent: { paddingTop: 4 },

  // Modal
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "65%",
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    gap: 12,
  },
  sheetTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  sheetSub: { fontSize: 13, color: Colors.foregroundMuted, marginTop: 2 },
  sheetBody: { paddingHorizontal: 20, paddingTop: 16 },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16, marginBottom: 24 },
  gridCell: { width: "45%", gap: 3 },
  gridLabel: { fontSize: 11, color: Colors.placeholder, textTransform: "uppercase", letterSpacing: 0.4 },
  gridValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },

  sendBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 8,
  },
  sendBtnDisabled: { opacity: 0.6 },
  sendBtnText: { fontSize: 15, fontWeight: "700", color: "#ffffff" },
  noEmail: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
    paddingVertical: 12,
  },
});

export function AbandonedCartsScreen() {
  return (
    <PermissionScreenGate anyOf={["orders.read"]} name="Abandoned Carts">
      <PlanScreenGate feature="abandonedCarts" featureName="Abandoned Carts">
        <AbandonedCartsScreenInner />
      </PlanScreenGate>
    </PermissionScreenGate>
  );
}
