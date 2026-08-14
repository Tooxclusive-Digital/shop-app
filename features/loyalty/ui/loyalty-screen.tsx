import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
  Modal,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { Toggle } from "@/shared/ui/toggle";
import { useCallback, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useLoyaltyPermissions } from "../hooks/use-loyalty-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { EmptyState } from "@/shared/ui/empty-state";
import MeditatingIllustration from "@/assets/illustrations/meditating.svg";
import {
  useGetLoyaltySettings,
  useGetTopCustomers,
  useUpsertLoyaltySettings,
} from "../hooks/use-loyalty";
import type { LoyaltySettings } from "../types/loyalty.type";
import type { TopCustomer } from "../types/loyalty.type";

function initials(first: string | null, last: string | null) {
  return [first?.[0], last?.[0]].filter(Boolean).join("").toUpperCase() || "?";
}

function CustomerRow({ item }: { item: TopCustomer }) {
  const name =
    [item.firstName, item.lastName].filter(Boolean).join(" ") || "Guest";
  return (
    <View style={styles.row}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {initials(item.firstName, item.lastName)}
        </Text>
      </View>
      <View style={styles.rowInfo}>
        <Text style={styles.rowName} numberOfLines={1}>
          {name}
        </Text>
        {item.email ? (
          <Text style={styles.rowSub} numberOfLines={1}>
            {item.email}
          </Text>
        ) : null}
      </View>
      <View style={styles.rowRight}>
        <Text style={styles.rowPoints}>{item.points.toLocaleString()} pts</Text>
        <Text style={styles.rowLifetime}>
          {item.lifetimeEarned.toLocaleString()} lifetime
        </Text>
      </View>
    </View>
  );
}

function EditRatesModal({
  visible,
  settings,
  onClose,
}: {
  visible: boolean;
  settings: LoyaltySettings | null | undefined;
  onClose: () => void;
}) {
  const { mutate: save, isPending } = useUpsertLoyaltySettings();
  const { money } = useFormatMoney();

  const [earnRate, setEarnRate] = useState("");
  const [earnAmount, setEarnAmount] = useState("");
  const [pointValue, setPointValue] = useState("");
  const [minPoints, setMinPoints] = useState("");

  const handleOpen = () => {
    setEarnRate(String(settings?.earnRate ?? 1));
    setEarnAmount(String(settings?.earnAmount ?? 100));
    setPointValue(
      String(((settings?.pointValueMinor ?? 1000) / 100).toFixed(2)),
    );
    setMinPoints(String(settings?.minRedemptionPoints ?? 50));
  };

  const handleSave = () => {
    save(
      {
        earnRate: Number(earnRate),
        earnAmount: Number(earnAmount),
        pointValueMinor: Math.round(Number(pointValue) * 100),
        minRedemptionPoints: Number(minPoints),
      },
      {
        onSuccess: onClose,
        onError: () => Alert.alert("Error", "Could not save loyalty rates."),
      },
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onShow={handleOpen}
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.modalSheet}
      >
        <View style={styles.modalHandle} />
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Edit rates</Text>
          <TouchableOpacity onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.foregroundMuted} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.modalBody}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.fieldRow}>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Points earned</Text>
              <TextInput
                style={styles.input}
                value={earnRate}
                onChangeText={setEarnRate}
                keyboardType="numeric"
                placeholder="1"
                placeholderTextColor={Colors.placeholder}
              />
              <Text style={styles.fieldHint}>Points per unit</Text>
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Per spend</Text>
              <TextInput
                style={styles.input}
                value={earnAmount}
                onChangeText={setEarnAmount}
                keyboardType="numeric"
                placeholder="100"
                placeholderTextColor={Colors.placeholder}
              />
              <Text style={styles.fieldHint}>
                e.g. {money(earnAmount || "100")} → {earnRate || "1"} pt
              </Text>
            </View>
          </View>

          <View style={styles.fieldRow}>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Point value</Text>
              <TextInput
                style={styles.input}
                value={pointValue}
                onChangeText={setPointValue}
                keyboardType="decimal-pad"
                placeholder="10.00"
                placeholderTextColor={Colors.placeholder}
              />
              <Text style={styles.fieldHint}>1 pt = {money(pointValue || "0")}</Text>
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Min to redeem</Text>
              <TextInput
                style={styles.input}
                value={minPoints}
                onChangeText={setMinPoints}
                keyboardType="numeric"
                placeholder="50"
                placeholderTextColor={Colors.placeholder}
              />
              <Text style={styles.fieldHint}>Minimum points required</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, isPending && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={isPending}
            activeOpacity={0.8}
          >
            <Text style={styles.saveBtnText}>
              {isPending ? "Saving…" : "Save rates"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function SettingsCard() {
  const { permissions } = useAuthPermissions();
  const { canManage } = useLoyaltyPermissions(permissions);
  const { data: settings } = useGetLoyaltySettings();
  const { mutate: save, isPending } = useUpsertLoyaltySettings();
  const { money } = useFormatMoney();
  const [editOpen, setEditOpen] = useState(false);

  const toggle = (val: boolean) => {
    save(
      { enabled: val },
      {
        onError: () =>
          Alert.alert("Error", "Could not update loyalty settings."),
      },
    );
  };

  const earnPerAmount = settings
    ? `${settings.earnRate} pt per ${money(settings.earnAmount)}`
    : "—";
  const redemptionRate = settings
    ? `1 pt = ${money(settings.pointValueMinor / 100)}`
    : "—";
  const minRedeem = settings ? `${settings.minRedemptionPoints} pts` : "—";

  return (
    <>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardIcon}>
            <Feather name="gift" size={18} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Loyalty Programme</Text>
            <Text style={styles.cardSub}>
              {settings?.enabled ? "Active" : "Paused"} · All stores
            </Text>
          </View>
          <Toggle
            value={settings?.enabled ?? false}
            onValueChange={toggle}
            disabled={isPending || !canManage}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Earn rate</Text>
            <Text style={styles.statValue}>{earnPerAmount}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Redemption</Text>
            <Text style={styles.statValue}>{redemptionRate}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Minimum</Text>
            <Text style={styles.statValue}>{minRedeem}</Text>
          </View>
        </View>

        {canManage && (
          <TouchableOpacity
            style={styles.editRatesBtn}
            onPress={() => setEditOpen(true)}
            activeOpacity={0.7}
          >
            <Feather name="edit-2" size={13} color={Colors.primary} />
            <Text style={styles.editRatesBtnText}>Edit rates</Text>
          </TouchableOpacity>
        )}
      </View>

      <EditRatesModal
        visible={editOpen}
        settings={settings}
        onClose={() => setEditOpen(false)}
      />
    </>
  );
}

export function LoyaltyScreen() {
  const contentWidth = useContentWidth();
  const tabBarHeight = useTabBarHeight();
  const [refreshing, setRefreshing] = useState(false);
  const { data: topCustomers = [], isLoading, refetch } = useGetTopCustomers();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Loyalty Program" />

        <FlatList
          data={topCustomers}
          keyExtractor={(item) => item.customerId}
          ListHeaderComponent={
            <View>
              <SettingsCard />
              {topCustomers.length > 0 ? (
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Top Customers</Text>
                </View>
              ) : null}
            </View>
          }
          renderItem={({ item }) => (
            <RowCard>
              <CustomerRow item={item} />
            </RowCard>
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={{ paddingBottom: tabBarHeight + 16 }}
          ListEmptyComponent={
            !isLoading ? (
              <EmptyState
                illustration={MeditatingIllustration}
                title="No loyalty data yet"
                description="Points are awarded automatically when orders are paid."
              />
            ) : null
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },

  card: {
    margin: 16,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
  },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  cardSub: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 1 },

  statsRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  statItem: { flex: 1, padding: 12, alignItems: "center", gap: 3 },
  statDivider: { width: 1, backgroundColor: Colors.borderFaint },
  statLabel: {
    fontSize: 10,
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  statValue: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
  },

  sectionHeader: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarText: { fontSize: 14, fontWeight: "600", color: Colors.primary },
  rowInfo: { flex: 1, gap: 2 },
  rowName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowSub: { fontSize: 12, color: Colors.foregroundMuted },
  rowRight: { alignItems: "flex-end", gap: 2 },
  rowPoints: { fontSize: 14, fontWeight: "600", color: Colors.primary },
  rowLifetime: { fontSize: 11, color: Colors.placeholder },

  editRatesBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  editRatesBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
    maxHeight: "75%",
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 4,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  modalTitle: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  modalBody: { padding: 20, gap: 16 },

  fieldRow: { flexDirection: "row", gap: 12 },
  field: { flex: 1, gap: 5 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  fieldHint: { fontSize: 11, color: Colors.placeholder },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },

  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { fontSize: 15, fontWeight: "600", color: "#fff" },
});
