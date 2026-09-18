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
import { useState, useEffect, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useBillingPermissions } from "@/features/billing/hooks/use-billing-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { SegmentedTabs, type SegmentedTab } from "@/shared/ui/segmented-tabs";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  useGetTaxes,
  useCreateTax,
  useUpdateTax,
  useDeactivateTax,
  useSetDefaultTax,
} from "../hooks/use-taxes";
import type { Tax, TaxActiveFilter } from "../types/tax.type";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

// ── Tax form sheet ───────────────────────────────────────────────────────────

type TaxForm = {
  name: string;
  code: string;
  ratePercent: string;
  isInclusive: boolean;
  isDefault: boolean;
  isActive: boolean;
  /** Per-tax channel flags: a tax can apply to the storefront and not the
   *  till, or the other way round. Invoices and quotes are not listed —
   *  a tax is picked per line there. */
  applyToWebsite: boolean;
  applyToPos: boolean;
};

const EMPTY_FORM: TaxForm = {
  name: "",
  code: "",
  ratePercent: "",
  isInclusive: false,
  isDefault: false,
  isActive: true,
  applyToWebsite: false,
  // Defaults on: a till sale is the case a merchant sets a tax up for.
  applyToPos: true,
};

function TaxSheet({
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
  initialValues?: Tax | null;
  onSubmit: (form: TaxForm) => Promise<void>;
  isSubmitting?: boolean;
}) {
  const [form, setForm] = useState<TaxForm>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialValues) {
      setForm({
        name: initialValues.name,
        code: initialValues.code ?? "",
        ratePercent: (initialValues.rateBps / 100).toString(),
        isInclusive: initialValues.isInclusive,
        isDefault: initialValues.isDefault,
        applyToWebsite: initialValues.applyToWebsite ?? false,
        applyToPos: initialValues.applyToPos ?? true,
        isActive: initialValues.isActive,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError(null);
  }, [open, mode, initialValues]);

  const setField = <K extends keyof TaxForm>(key: K, value: TaxForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    if (!form.name.trim()) {
      setError("Name is required");
      return;
    }
    const rate = parseFloat(form.ratePercent);
    if (!form.ratePercent || isNaN(rate) || rate < 0 || rate > 1000) {
      setError("Enter a valid rate between 0 and 1000%");
      return;
    }
    setError(null);
    try {
      await onSubmit(form);
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not save — please try again.");
    }
  };

  return (
    <SheetModal visible={open} onClose={onClose} padded={false} keyboardAvoiding>
      <View style={styles.header}>
        <Text style={styles.title}>
          {mode === "edit" ? "Edit Tax Rate" : "Add Tax Rate"}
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
        <Text style={styles.fieldLabel}>Name<RequiredMark /></Text>
        <TextInput
          style={styles.input}
          value={form.name}
          onChangeText={(v) => setField("name", v)}
          placeholder="e.g. VAT"
          placeholderTextColor={Colors.placeholder}
          autoCapitalize="words"
        />

        {/* Paired: a code and a rate are both short, and stacking them
            was two full-width fields of height in a sheet a merchant
            already has to scroll. */}
        <View style={styles.fieldRow}>
          <View style={styles.fieldCol}>
            <Text style={styles.fieldLabel}>
              Code <Text style={styles.optional}>(optional)</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={form.code}
              onChangeText={(v) => setField("code", v)}
              placeholder="VAT_NG"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="characters"
            />
          </View>

          <View style={styles.fieldCol}>
            <Text style={styles.fieldLabel}>Rate (%)<RequiredMark /></Text>
            <TextInput
              style={styles.input}
              value={form.ratePercent}
              onChangeText={(v) => setField("ratePercent", v)}
              placeholder="7.5"
              placeholderTextColor={Colors.placeholder}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        <View style={styles.groupHeader}>
          <Text style={styles.groupTitle}>Where this tax applies</Text>
          <Text style={styles.hint}>
            A tax can apply to some channels and not others. Invoices and
            quotes aren&apos;t listed — you pick a tax per line there.
          </Text>
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchLabelWrap}>
            <Text style={styles.switchLabel}>Website checkout</Text>
            <Text style={styles.hint}>
              Orders your customers place on your storefront.
            </Text>
          </View>
          <Toggle
            value={form.applyToWebsite}
            onValueChange={(v) => setField("applyToWebsite", v)}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchLabelWrap}>
            <Text style={styles.switchLabel}>POS checkout</Text>
            <Text style={styles.hint}>Sales rung up at the till.</Text>
          </View>
          <Toggle
            value={form.applyToPos}
            onValueChange={(v) => setField("applyToPos", v)}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchLabelWrap}>
            <Text style={styles.switchLabel}>Inclusive tax</Text>
            <Text style={styles.hint}>
              Rate is already included in item prices.
            </Text>
          </View>
          <Toggle
            value={form.isInclusive}
            onValueChange={(v) => setField("isInclusive", v)}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchLabelWrap}>
            <Text style={styles.switchLabel}>Set as default</Text>
            <Text style={styles.hint}>
              Applied automatically to new orders.
            </Text>
          </View>
          <Toggle
            value={form.isDefault}
            onValueChange={(v) => setField("isDefault", v)}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchLabelWrap}>
            <Text style={styles.switchLabel}>Active</Text>
            <Text style={styles.hint}>
              Inactive tax rates aren't applied to orders.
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
          {mode === "edit" ? "Save Changes" : "Add Tax Rate"}
        </Button>
        <View style={{ height: 40 }} />
      </KeyboardAwareScrollView>
    </SheetModal>
  );
}

// ── Tax row ───────────────────────────────────────────────────────────────────

function TaxRow({
  tax,
  onEdit,
  onDelete,
  onToggle,
  onSetDefault,
}: {
  tax: Tax;
  onEdit?: () => void;
  onDelete?: () => void;
  onToggle: () => void;
  onSetDefault: () => void;
}) {
  const ratePercent = tax.rateBps / 100;

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onEdit}
    >
      <View style={styles.rowLeft}>
        <View style={styles.rowNameRow}>
          <Text style={styles.rowName}>{tax.name}</Text>
          {tax.code ? <Text style={styles.rowCode}>{tax.code}</Text> : null}
        </View>
        <View style={styles.badgeRow}>
          <Text style={styles.rowRate}>
            {ratePercent % 1 === 0 ? ratePercent.toFixed(0) : ratePercent}%
          </Text>
          {tax.isInclusive && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Inclusive</Text>
            </View>
          )}
          {/* Which checkouts this applies to, on the row: a merchant with
              two taxes needs to tell them apart without opening both. */}
          {tax.applyToWebsite && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Website</Text>
            </View>
          )}
          {tax.applyToPos && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>POS</Text>
            </View>
          )}
          {tax.isDefault && (
            <View style={[styles.badge, styles.badgeDefault]}>
              <Feather name="star" size={10} color={Colors.primary} />
              <Text style={[styles.badgeText, styles.badgeDefaultText]}>
                Default
              </Text>
            </View>
          )}
        </View>
        {!tax.isDefault && (
          <Pressable
            onPress={onSetDefault}
            hitSlop={8}
            style={styles.setDefaultBtn}
          >
            <Text style={styles.setDefaultText}>Set as default</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.rowRight}>
        <Toggle value={tax.isActive} onValueChange={onToggle} />
        {onDelete && (
          <Pressable onPress={onDelete} hitSlop={8}>
            <Feather name="trash-2" size={16} color={Colors.error} />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

const TABS: SegmentedTab<TaxActiveFilter>[] = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "All", value: "all" },
];

function TaxSettingsScreenInner() {
  const { permissions } = useAuthPermissions();
  const { canCreateTax, canUpdateTax, canDeleteTax } =
    useBillingPermissions(permissions);
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const [tab, setTab] = useState<TaxActiveFilter>("active");

  const {
    data: taxes = [],
    isLoading,
    refetch,
  } = useGetTaxes(activeStoreId, tab);
  const { mutateAsync: create, isPending: creating } = useCreateTax();
  const { mutateAsync: update, isPending: updating } = useUpdateTax();
  const { mutateAsync: deactivate } = useDeactivateTax();
  const { mutateAsync: setDefault } = useSetDefaultTax();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [selected, setSelected] = useState<Tax | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const openCreate = () => {
    setMode("create");
    setSelected(null);
    setSheetOpen(true);
  };
  const openEdit = (tax: Tax) => {
    setMode("edit");
    setSelected(tax);
    setSheetOpen(true);
  };

  const handleSubmit = async (form: TaxForm) => {
    const payload = {
      name: form.name.trim(),
      code: form.code.trim() || undefined,
      rateBps: Math.round(parseFloat(form.ratePercent) * 100),
      isInclusive: form.isInclusive,
      isDefault: form.isDefault,
      isActive: form.isActive,
      applyToWebsite: form.applyToWebsite,
      applyToPos: form.applyToPos,
    };
    if (mode === "create") {
      await create(payload);
    } else if (selected) {
      await update({ id: selected.id, ...payload });
    }
  };

  const handleDelete = (tax: Tax) => {
    Alert.alert(
      "Delete Tax Rate",
      `Delete "${tax.name}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deactivate(tax.id);
            } catch {
              Alert.alert("Error", "Failed to delete tax rate");
            }
          },
        },
      ],
    );
  };

  const handleToggle = async (tax: Tax) => {
    try {
      await update({ id: tax.id, isActive: !tax.isActive });
    } catch {
      Alert.alert("Error", "Failed to update tax rate");
    }
  };

  const handleSetDefault = async (tax: Tax) => {
    try {
      await setDefault(tax.id);
    } catch {
      Alert.alert("Error", "Failed to set default tax rate");
    }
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
          title="Tax Settings"
          right={
            canCreateTax ? (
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
            data={taxes}
            keyExtractor={(t) => t.id}
            renderItem={({ item }) => (
              <RowCard>
                <TaxRow
                  tax={item}
                  onEdit={canUpdateTax ? () => openEdit(item) : undefined}
                  onDelete={canDeleteTax ? () => handleDelete(item) : undefined}
                  onToggle={() => handleToggle(item)}
                  onSetDefault={() => handleSetDefault(item)}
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
              taxes.length === 0 ? styles.emptyContainer : styles.listContent
            }
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="percent"
                title="No tax rates yet"
                description="Add a tax rate to start charging tax on orders."
                primaryAction={{ label: "Add Tax Rate", onPress: openCreate }}
              />
            }
          />
        )}

        <TaxSheet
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

export function TaxSettingsScreen() {
  return (
    <PlanScreenGate feature="taxSettings" featureName="Tax Settings">
      <TaxSettingsScreenInner />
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
  rowLeft: { flex: 1, gap: 6 },
  rowNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowCode: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowRate: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  badgeDefault: { borderColor: Colors.primary },
  badgeText: { fontSize: 10, fontWeight: "600", color: Colors.foregroundMuted },
  badgeDefaultText: { color: Colors.primary },
  setDefaultBtn: { alignSelf: "flex-start" },
  setDefaultText: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  rowRight: { flexDirection: "row", alignItems: "center", gap: 14 },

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
  fieldRow: { flexDirection: "row", gap: 12 },
  fieldCol: { flex: 1, minWidth: 0 },
  groupHeader: { marginTop: 18, marginBottom: 4, gap: 2 },
  groupTitle: { fontSize: 13, fontWeight: "700", color: Colors.foreground },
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
