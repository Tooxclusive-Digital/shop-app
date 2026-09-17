import {
  View,
  Text,
  Pressable,
  FlatList,
  StyleSheet,
  TextInput,
  Alert,
  RefreshControl,
} from "react-native";
import { Toggle } from "@/shared/ui/toggle";
import { useState, useCallback, useEffect } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useDiscountPermissions } from "../hooks/use-discount-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Button } from "@/shared/ui/button";
import { DateField } from "@/shared/ui/date-field";
import { Colors } from "@/shared/constants/colors";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { SegmentedTabs, type SegmentedTab } from "@/shared/ui/segmented-tabs";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import {
  useGetDiscountCodes,
  useCreateDiscountCode,
  useUpdateDiscountCode,
  useDeleteDiscountCode,
} from "../hooks/use-discounts";
import type {
  DiscountCode,
  DiscountEligibility,
  DiscountStatusFilter,
  DiscountType,
} from "../types/discount.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

// ── Discount form sheet ──────────────────────────────────────────────────────

type DiscountForm = {
  code: string;
  description: string;
  type: DiscountType;
  value: string;
  minimumPurchaseAmount: string;
  maxDiscountAmount: string;
  usageLimitTotal: string;
  usageLimitPerCustomer: string;
  eligibility: DiscountEligibility;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
};

const EMPTY_FORM: DiscountForm = {
  code: "",
  description: "",
  type: "percentage",
  value: "",
  minimumPurchaseAmount: "",
  maxDiscountAmount: "",
  usageLimitTotal: "",
  usageLimitPerCustomer: "1",
  eligibility: "all",
  startsAt: "",
  endsAt: "",
  isActive: true,
};

const TYPE_OPTIONS: { value: DiscountType; label: string }[] = [
  { value: "percentage", label: "% Off" },
  { value: "fixed", label: "Amount Off" },
  { value: "free_shipping", label: "Free Shipping" },
];

function DiscountSheet({
  open,
  onClose,
  mode,
  initialValues,
  onSubmit,
  isSubmitting,
}: {
  open: boolean;
  onClose: () => void;
  mode: "create" | "edit";
  initialValues?: DiscountCode | null;
  onSubmit: (form: DiscountForm) => Promise<void>;
  isSubmitting?: boolean;
}) {
  const [form, setForm] = useState<DiscountForm>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialValues) {
      setForm({
        code: initialValues.code,
        description: initialValues.description ?? "",
        type: initialValues.type,
        value: initialValues.value != null ? String(initialValues.value) : "",
        minimumPurchaseAmount:
          initialValues.minimumPurchaseAmount != null
            ? String(initialValues.minimumPurchaseAmount)
            : "",
        maxDiscountAmount:
          initialValues.maxDiscountAmount != null
            ? String(initialValues.maxDiscountAmount)
            : "",
        usageLimitTotal:
          initialValues.usageLimitTotal != null
            ? String(initialValues.usageLimitTotal)
            : "",
        usageLimitPerCustomer: String(initialValues.usageLimitPerCustomer ?? 1),
        eligibility: initialValues.eligibility,
        startsAt: initialValues.startsAt
          ? initialValues.startsAt.slice(0, 10)
          : "",
        endsAt: initialValues.endsAt ? initialValues.endsAt.slice(0, 10) : "",
        isActive: initialValues.isActive,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError(null);
  }, [open, mode, initialValues]);

  const setField = <K extends keyof DiscountForm>(
    key: K,
    value: DiscountForm[K],
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    if (!form.code.trim()) {
      setError("Code is required");
      return;
    }
    if (form.type !== "free_shipping") {
      const value = parseFloat(form.value);
      if (!form.value || isNaN(value) || value <= 0) {
        setError("Enter a valid value");
        return;
      }
      if (form.type === "percentage" && value > 100) {
        setError("Percentage cannot exceed 100");
        return;
      }
    }
    setError(null);
    try {
      await onSubmit(form);
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Failed to save");
    }
  };

  return (
    <SheetModal visible={open} onClose={onClose} padded={false} keyboardAvoiding>
      <View style={styles.header}>
        <Text style={styles.title}>
          {mode === "edit" ? "Edit Discount Code" : "Create Discount Code"}
        </Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      <KeyboardAwareScrollView
        style={styles.body}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.fieldLabel}>Code<RequiredMark /></Text>
        <TextInput
          style={[styles.input, styles.inputMono]}
          value={form.code}
          onChangeText={(v) => setField("code", v.toUpperCase())}
          placeholder="SUMMER25"
          placeholderTextColor={Colors.placeholder}
          autoCapitalize="characters"
          autoCorrect={false}
        />

        <Text style={styles.fieldLabel}>
          Description <Text style={styles.optional}>(optional)</Text>
        </Text>
        <TextInput
          style={styles.input}
          value={form.description}
          onChangeText={(v) => setField("description", v)}
          placeholder="Summer sale for returning customers"
          placeholderTextColor={Colors.placeholder}
        />

        <Text style={styles.fieldLabel}>Discount type<RequiredMark /></Text>
        <View style={styles.typeRow}>
          {TYPE_OPTIONS.map((opt) => {
            const active = form.type === opt.value;
            return (
              <Pressable
                key={opt.value}
                style={[styles.typeChip, active && styles.typeChipActive]}
                onPress={() => setField("type", opt.value)}
              >
                <Text
                  style={[
                    styles.typeChipText,
                    active && styles.typeChipTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {form.type !== "free_shipping" && (
          <>
            <Text style={styles.fieldLabel}>
              {form.type === "percentage" ? "Percentage (%)" : "Amount"}
              <RequiredMark />
            </Text>
            <TextInput
              style={styles.input}
              value={form.value}
              onChangeText={(v) => setField("value", v)}
              placeholder={form.type === "percentage" ? "15" : "2000"}
              placeholderTextColor={Colors.placeholder}
              keyboardType="decimal-pad"
            />
          </>
        )}

        {form.type === "percentage" && (
          <>
            <Text style={styles.fieldLabel}>
              Maximum discount amount{" "}
              <Text style={styles.optional}>(optional)</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={form.maxDiscountAmount}
              onChangeText={(v) => setField("maxDiscountAmount", v)}
              placeholder="No cap"
              placeholderTextColor={Colors.placeholder}
              keyboardType="decimal-pad"
            />
          </>
        )}

        <Text style={styles.fieldLabel}>
          Minimum purchase amount{" "}
          <Text style={styles.optional}>(optional)</Text>
        </Text>
        <TextInput
          style={styles.input}
          value={form.minimumPurchaseAmount}
          onChangeText={(v) => setField("minimumPurchaseAmount", v)}
          placeholder="No minimum"
          placeholderTextColor={Colors.placeholder}
          keyboardType="decimal-pad"
        />

        <View style={styles.row2}>
          <View style={styles.row2Col}>
            <Text style={styles.fieldLabel}>
              Total uses <Text style={styles.optional}>(optional)</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={form.usageLimitTotal}
              onChangeText={(v) => setField("usageLimitTotal", v)}
              placeholder="Unlimited"
              placeholderTextColor={Colors.placeholder}
              keyboardType="number-pad"
            />
          </View>
          <View style={styles.row2Col}>
            <Text style={styles.fieldLabel}>Uses per customer</Text>
            <TextInput
              style={styles.input}
              value={form.usageLimitPerCustomer}
              onChangeText={(v) => setField("usageLimitPerCustomer", v)}
              placeholder="1"
              placeholderTextColor={Colors.placeholder}
              keyboardType="number-pad"
            />
          </View>
        </View>

        <Text style={styles.fieldLabel}>Who can use this code</Text>
        <View style={styles.typeRow}>
          <Pressable
            style={[
              styles.typeChip,
              form.eligibility === "all" && styles.typeChipActive,
            ]}
            onPress={() => setField("eligibility", "all")}
          >
            <Text
              style={[
                styles.typeChipText,
                form.eligibility === "all" && styles.typeChipTextActive,
              ]}
            >
              All customers
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.typeChip,
              form.eligibility === "first_time_customer" &&
                styles.typeChipActive,
            ]}
            onPress={() => setField("eligibility", "first_time_customer")}
          >
            <Text
              style={[
                styles.typeChipText,
                form.eligibility === "first_time_customer" &&
                  styles.typeChipTextActive,
              ]}
            >
              First-time only
            </Text>
          </Pressable>
        </View>

        <View style={styles.row2}>
          <View style={styles.row2Col}>
            <Text style={styles.fieldLabel}>
              Starts <Text style={styles.optional}>(optional)</Text>
            </Text>
            <DateField
              value={form.startsAt}
              onChange={(v) => setField("startsAt", v)}
              maximumDate={
                form.endsAt ? new Date(`${form.endsAt}T00:00:00`) : undefined
              }
            />
          </View>
          <View style={styles.row2Col}>
            <Text style={styles.fieldLabel}>
              Ends <Text style={styles.optional}>(optional)</Text>
            </Text>
            <DateField
              value={form.endsAt}
              onChange={(v) => setField("endsAt", v)}
              minimumDate={
                form.startsAt
                  ? new Date(`${form.startsAt}T00:00:00`)
                  : undefined
              }
            />
          </View>
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchLabelWrap}>
            <Text style={styles.switchLabel}>Active</Text>
            <Text style={styles.hint}>
              Inactive codes can&apos;t be redeemed.
            </Text>
          </View>
          <Toggle
            value={form.isActive}
            onValueChange={(v) => setField("isActive", v)}
          />
        </View>

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button
          onPress={handleSave}
          loading={isSubmitting}
          style={styles.submitBtn}
        >
          {mode === "edit" ? "Save Changes" : "Create Discount"}
        </Button>
        <View style={{ height: 40 }} />
      </KeyboardAwareScrollView>
    </SheetModal>
  );
}

// ── Discount row ──────────────────────────────────────────────────────────────

const TYPE_LABEL: Record<DiscountType, string> = {
  percentage: "Percentage",
  fixed: "Fixed amount",
  free_shipping: "Free shipping",
};

function formatValue(row: DiscountCode, money: (value: unknown) => string) {
  if (row.type === "free_shipping") return "Free shipping";
  if (row.type === "percentage") return `${Number(row.value ?? 0)}%`;
  return money(row.value ?? 0);
}

function isExpired(row: DiscountCode) {
  return !!row.endsAt && new Date(row.endsAt) < new Date();
}

function DiscountRow({
  discount,
  onEdit,
  onDelete,
}: {
  discount: DiscountCode;
  onEdit: () => void;
  onDelete?: () => void;
}) {
  const expired = isExpired(discount);
  const { money } = useFormatMoney();

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onEdit}
    >
      <View style={styles.rowLeft}>
        <View style={styles.rowNameRow}>
          <Text style={styles.rowCode}>{discount.code}</Text>
          <View
            style={[
              styles.badge,
              expired
                ? styles.badgeMuted
                : discount.isActive
                  ? styles.badgeActive
                  : styles.badgeMuted,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                !expired && discount.isActive && styles.badgeTextActive,
              ]}
            >
              {expired ? "Expired" : discount.isActive ? "Active" : "Inactive"}
            </Text>
          </View>
        </View>
        <Text style={styles.rowMeta}>
          {TYPE_LABEL[discount.type]} · {formatValue(discount, money)}
        </Text>
        <Text style={styles.rowUsage}>
          {discount.timesRedeemed}
          {discount.usageLimitTotal != null
            ? ` / ${discount.usageLimitTotal}`
            : ""}{" "}
          used ·{" "}
          {discount.eligibility === "first_time_customer"
            ? "First-time only"
            : "All customers"}
        </Text>
      </View>
      {onDelete && (
        <Pressable onPress={onDelete} hitSlop={8}>
          <Feather name="trash-2" size={16} color={Colors.error} />
        </Pressable>
      )}
    </Pressable>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

const TABS: SegmentedTab<DiscountStatusFilter>[] = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "All", value: "all" },
];

function DiscountsScreenInner() {
  const contentWidth = useContentWidth();
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreateDiscount, canDelete: canDeleteDiscount } =
    useDiscountPermissions(permissions);
  const { activeStoreId } = useStoreScope();
  const [tab, setTab] = useState<DiscountStatusFilter>("active");

  const {
    data: discounts = [],
    isLoading,
    refetch,
  } = useGetDiscountCodes(activeStoreId, tab);
  const { mutateAsync: create, isPending: creating } = useCreateDiscountCode();
  const { mutateAsync: update, isPending: updating } = useUpdateDiscountCode();
  const { mutateAsync: deleteDiscount } = useDeleteDiscountCode();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [selected, setSelected] = useState<DiscountCode | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const openCreate = () => {
    setMode("create");
    setSelected(null);
    setSheetOpen(true);
  };
  const openEdit = (discount: DiscountCode) => {
    setMode("edit");
    setSelected(discount);
    setSheetOpen(true);
  };

  const handleSubmit = async (form: DiscountForm) => {
    const payload = {
      code: form.code.trim(),
      description: form.description.trim() || undefined,
      type: form.type,
      value:
        form.type !== "free_shipping" && form.value
          ? parseFloat(form.value)
          : undefined,
      minimumPurchaseAmount: form.minimumPurchaseAmount
        ? parseFloat(form.minimumPurchaseAmount)
        : undefined,
      maxDiscountAmount: form.maxDiscountAmount
        ? parseFloat(form.maxDiscountAmount)
        : undefined,
      usageLimitTotal: form.usageLimitTotal
        ? parseInt(form.usageLimitTotal, 10)
        : undefined,
      usageLimitPerCustomer: form.usageLimitPerCustomer
        ? parseInt(form.usageLimitPerCustomer, 10)
        : 1,
      eligibility: form.eligibility,
      startsAt: form.startsAt.trim() || undefined,
      endsAt: form.endsAt.trim() || undefined,
      isActive: form.isActive,
    };

    if (mode === "create") {
      await create(payload);
    } else if (selected) {
      await update({ id: selected.id, ...payload });
    }
  };

  const handleDelete = (discount: DiscountCode) => {
    Alert.alert(
      "Delete Discount Code",
      `Delete "${discount.code}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDiscount(discount.id);
            } catch {
              Alert.alert("Error", "Failed to delete discount code");
            }
          },
        },
      ],
    );
  };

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
        <WashHeader
          title="Discounts"
          right={
            canCreateDiscount ? (
              <Pressable style={styles.headerAddBtn} onPress={openCreate}>
                <Feather name="plus" size={20} color="#fff" />
              </Pressable>
            ) : undefined
          }
        />

        <View style={styles.tabsWrapper}>
          <SegmentedTabs tabs={TABS} value={tab} onChange={setTab} />
        </View>

        {isLoading ? (
          <SkeletonList
            count={4}
            RowComponent={() => <SkeletonListRow lines={2} />}
          />
        ) : (
          <FlatList
            data={discounts}
            keyExtractor={(d) => d.id}
            renderItem={({ item }) => (
              <RowCard>
                <DiscountRow
                  discount={item}
                  onEdit={() => openEdit(item)}
                  onDelete={
                    canDeleteDiscount ? () => handleDelete(item) : undefined
                  }
                />
              </RowCard>
            )}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
            contentContainerStyle={
              discounts.length === 0
                ? styles.emptyContainer
                : styles.listContent
            }
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="tag"
                title="No discount codes yet"
                description="Create a percentage, fixed-amount, or free-shipping code and share it with customers."
                primaryAction={
                  canCreateDiscount
                    ? { label: "Create Discount", onPress: openCreate }
                    : undefined
                }
              />
            }
          />
        )}

        <DiscountSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          mode={mode}
          initialValues={selected}
          onSubmit={handleSubmit}
          isSubmitting={creating || updating}
        />
      </View>
    </SafeAreaView>
  );
}

export function DiscountsScreen() {
  return (
    <PlanScreenGate feature="discountCodes" featureName="Discounts">
      <DiscountsScreenInner />
    </PlanScreenGate>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  headerAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  tabsWrapper: { paddingTop: 10, paddingBottom: 10, paddingHorizontal: 16 },
  listContent: { paddingTop: 4, paddingBottom: 40 },
  emptyContainer: { flex: 1 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  rowPressed: { backgroundColor: Colors.muted },
  rowLeft: { flex: 1, gap: 4 },
  rowNameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowCode: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    fontFamily: "monospace",
  },
  rowMeta: { fontSize: 12, color: Colors.foregroundMuted },
  rowUsage: { fontSize: 11, color: Colors.subtle },

  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeActive: {},
  badgeMuted: {},
  badgeText: { fontSize: 10, fontWeight: "600", color: Colors.foregroundMuted },
  badgeTextActive: { color: Colors.primary },

  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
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
  body: { padding: 16 },

  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 16,
  },
  optional: {
    fontSize: 11,
    color: Colors.placeholder,
    fontWeight: "400",
    textTransform: "none",
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  inputMono: { fontFamily: "monospace" },

  row2: { flexDirection: "row", gap: 12 },
  row2Col: { flex: 1 },

  typeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  typeChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  typeChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  typeChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  typeChipTextActive: { color: "#fff" },

  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 20,
    gap: 12,
  },
  switchLabelWrap: { flex: 1, gap: 2 },
  switchLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  hint: { fontSize: 11, color: Colors.subtle, marginTop: 2 },
  errorBox: {
    marginTop: 20,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: { marginTop: 20 },
});
