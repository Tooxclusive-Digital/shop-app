import {
  View,
  Text,
  Pressable,
  FlatList,
  StyleSheet,
  TextInput,
  ScrollView,
  Alert,
  RefreshControl,
} from "react-native";
import { useState, useEffect, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useShippingPermissions } from "@/features/shipping/hooks/use-shipping-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { NIGERIA_STATES } from "@/shared/constants/nigeria-states";
import StrollingIllustration from "@/assets/illustrations/strolling.svg";
import {
  useGetShippingOptions,
  useCreateShippingOption,
  useUpdateShippingOption,
  useDeleteShippingOption,
  useToggleShippingOption,
  type ShippingOption,
} from "../hooks/use-shipping-options";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useFormatMoney } from "@/shared/hooks/use-format-money";

// ── States picker modal ───────────────────────────────────────────────────────

function StatesPickerModal({
  open,
  onClose,
  selected,
  onConfirm,
  singleSelect = false,
}: {
  open: boolean;
  onClose: () => void;
  selected: string[];
  onConfirm: (states: string[]) => void;
  singleSelect?: boolean;
}) {
  const [draft, setDraft] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (open) {
      setDraft(selected);
      setSearch("");
    }
  }, [open, selected]);

  const filtered = NIGERIA_STATES.filter((s) =>
    s.toLowerCase().includes(search.toLowerCase()),
  );

  const toggle = (state: string) => {
    if (singleSelect) {
      setDraft((prev) => (prev.includes(state) ? [] : [state]));
    } else {
      setDraft((prev) =>
        prev.includes(state) ? prev.filter((s) => s !== state) : [...prev, state],
      );
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      padded={false}
      sheetStyle={{ maxHeight: "75%" }}
      keyboardAvoiding
    >
        <View style={styles.header}>
          <Text style={styles.title}>
            {singleSelect ? "Select State" : "Select States"}
          </Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <View style={styles.searchRow}>
          <Feather name="search" size={16} color={Colors.placeholder} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search states..."
            placeholderTextColor={Colors.placeholder}
            value={search}
            onChangeText={setSearch}
            autoFocus
          />
          {!singleSelect && draft.length > 0 && (
            <Text style={styles.selectedCount}>{draft.length} selected</Text>
          )}
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(s) => s}
          keyboardShouldPersistTaps="handled"
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          renderItem={({ item }) => {
            const checked = draft.includes(item);
            return (
              <Pressable style={styles.stateRow} onPress={() => toggle(item)}>
                <Text style={styles.stateLabel}>{item}</Text>
                <View style={[
                  singleSelect ? styles.radio : styles.checkbox,
                  checked && styles.checkboxChecked,
                ]}>
                  {checked && <Feather name="check" size={12} color="#fff" />}
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.emptySearch}>No states found</Text>
          }
        />

        <View style={styles.pickerFooter}>
          <Pressable style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>
          <Pressable
            style={styles.confirmBtn}
            onPress={() => { onConfirm(draft); onClose(); }}
          >
            <Text style={styles.confirmBtnText}>Confirm</Text>
          </Pressable>
        </View>
      </SheetModal>
  );
}

// ── Option form sheet ─────────────────────────────────────────────────────────

type OptionForm = { name: string; price: string; states: string[]; area: string };

function OptionSheet({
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
  initialValues?: ShippingOption | null;
  onSubmit: (form: OptionForm) => Promise<void>;
  isSubmitting?: boolean;
}) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [states, setStates] = useState<string[]>([]);
  const [area, setArea] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasArea = area.trim().length > 0;

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialValues) {
      setName(initialValues.name);
      setPrice(initialValues.price.toString());
      setStates(initialValues.states);
      setArea(initialValues.area ?? "");
    } else {
      setName(""); setPrice(""); setStates([]); setArea("");
    }
    setError(null);
  }, [open, mode, initialValues]);

  const statesLabel =
    states.length === 0
      ? hasArea ? "Select a state" : "Nationwide (catch-all)"
      : states.length <= 3
        ? states.join(", ")
        : `${states.slice(0, 3).join(", ")} +${states.length - 3} more`;

  const handleSave = async () => {
    if (!name.trim()) { setError("Name is required"); return; }
    if (!price || isNaN(parseFloat(price)) || parseFloat(price) < 0) {
      setError("Enter a valid delivery fee"); return;
    }
    if (hasArea && states.length !== 1) {
      setError("Select exactly one state when an area is specified"); return;
    }
    setError(null);
    try {
      await onSubmit({ name: name.trim(), price, states, area: area.trim() });
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not save — please try again.");
    }
  };

  return (
    <>
      <SheetModal
        visible={open && !pickerOpen}
        onClose={onClose}
        keyboardAvoiding
        padded={false}
      >
          <View style={styles.header}>
            <Text style={styles.title}>
              {mode === "edit" ? "Edit Shipping Option" : "Add Shipping Option"}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Feather name="x" size={22} color={Colors.placeholder} />
            </Pressable>
          </View>

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            <Text style={styles.fieldLabel}>Name *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Lagos Island, Nationwide"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />

            <Text style={styles.fieldLabel}>Delivery fee *</Text>
            <TextInput
              style={styles.input}
              value={price}
              onChangeText={setPrice}
              placeholder="0.00"
              placeholderTextColor={Colors.placeholder}
              keyboardType="decimal-pad"
            />

            <Text style={styles.fieldLabel}>
              {hasArea ? "State" : "States covered"}
            </Text>
            <Pressable
              style={styles.statesPickerBtn}
              onPress={() => setPickerOpen(true)}
            >
              <Text
                style={[
                  styles.statesPickerText,
                  states.length === 0 && styles.statesPickerPlaceholder,
                ]}
                numberOfLines={1}
              >
                {statesLabel}
              </Text>
              <Feather name="chevron-down" size={16} color={Colors.placeholder} />
            </Pressable>
            {!hasArea && (
              <Text style={styles.hint}>
                Leave empty to apply to all states nationwide.
              </Text>
            )}

            <Text style={styles.fieldLabel}>
              Area / LGA{" "}
              <Text style={styles.optional}>(optional)</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={area}
              onChangeText={setArea}
              placeholder="e.g. Mainland, Island, Ikeja"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />
            <Text style={styles.hint}>
              For sub-state pricing. Requires exactly one state selected.
            </Text>

            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <Button onPress={handleSave} loading={isSubmitting} style={styles.submitBtn}>
              {mode === "edit" ? "Save Changes" : "Add Option"}
            </Button>
            <View style={{ height: 40 }} />
          </ScrollView>
        </SheetModal>

      <StatesPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        selected={states}
        onConfirm={setStates}
        singleSelect={hasArea}
      />
    </>
  );
}

// ── Option row ────────────────────────────────────────────────────────────────

function OptionRow({
  option,
  onEdit,
  onDelete,
  onToggle,
}: {
  option: ShippingOption;
  onEdit: () => void;
  onDelete?: () => void;
  onToggle: () => void;
}) {
  const { money } = useFormatMoney();
  const coverageText =
    option.states.length === 0
      ? "All states"
      : option.area
        ? `${option.states[0]} · ${option.area}`
        : option.states.length <= 3
          ? option.states.join(", ")
          : `${option.states.slice(0, 3).join(", ")} +${option.states.length - 3} more`;

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onEdit}
    >
      <View style={styles.rowLeft}>
        <View style={styles.rowNameRow}>
          <Text style={styles.rowName}>{option.name}</Text>
          <View style={[styles.statusDot, option.isActive ? styles.statusActive : styles.statusInactive]} />
        </View>
        <Text style={styles.rowMeta}>{coverageText}</Text>
      </View>
      <View style={styles.rowRight}>
        <Text style={styles.rowFee}>
          {money(option.price)}
        </Text>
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

export function ShippingOptionsScreen() {
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreateShipping, canDelete: canDeleteShipping } =
    useShippingPermissions(permissions);
  const contentWidth = useContentWidth();
  const { data: options = [], isLoading, refetch } = useGetShippingOptions();
  const { mutateAsync: create, isPending: creating } = useCreateShippingOption();
  const { mutateAsync: update, isPending: updating } = useUpdateShippingOption();
  const { mutateAsync: remove } = useDeleteShippingOption();
  const { mutateAsync: toggle } = useToggleShippingOption();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [selected, setSelected] = useState<ShippingOption | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const openCreate = () => { setMode("create"); setSelected(null); setSheetOpen(true); };
  const openEdit = (opt: ShippingOption) => { setMode("edit"); setSelected(opt); setSheetOpen(true); };

  const handleSubmit = async (form: OptionForm) => {
    const payload = {
      name: form.name,
      states: form.states,
      area: form.area || undefined,
      price: parseFloat(form.price),
      isActive: true,
    };
    if (mode === "create") {
      await create(payload);
    } else if (selected) {
      await update({ id: selected.id, ...payload });
    }
  };

  const handleDelete = (opt: ShippingOption) => {
    Alert.alert(
      "Delete Option",
      `Delete "${opt.name}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try { await remove(opt.id); }
            catch { Alert.alert("Error", "Failed to delete option"); }
          },
        },
      ],
    );
  };

  const handleToggle = async (opt: ShippingOption) => {
    try { await toggle(opt.id); } catch {}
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
        title="Shipping Options"
        right={
          canCreateShipping ? (
            <Pressable style={styles.headerAddBtn} onPress={openCreate}>
              <Feather name="plus" size={20} color="#fff" />
            </Pressable>
          ) : undefined
        }
      />


      {isLoading ? (
        <SkeletonList count={4} RowComponent={() => <SkeletonListRow lines={2} />} />
      ) : (
        <FlatList
          data={options}
          keyExtractor={(o) => o.id}
          renderItem={({ item }) => (
            <RowCard>
              <OptionRow
                option={item}
                onEdit={() => openEdit(item)}
                onDelete={canDeleteShipping ? () => handleDelete(item) : undefined}
                onToggle={() => handleToggle(item)}
              />
            </RowCard>
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
          contentContainerStyle={options.length === 0 ? styles.emptyContainer : styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState
              illustration={StrollingIllustration}
              title="No shipping options"
              description="Tap + to add your first shipping option."
            />
          }
        />
      )}

      <OptionSheet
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
  rowLeft: { flex: 1, gap: 3 },
  rowNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusActive: { backgroundColor: "#22c55e" },
  statusInactive: { backgroundColor: Colors.border },
  rowMeta: { fontSize: 12, color: Colors.placeholder },
  rowRight: { flexDirection: "row", alignItems: "center", gap: 12 },
  rowFee: { fontSize: 14, fontWeight: "600", color: Colors.foreground },

  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  handle: {
    width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2,
    alignSelf: "center", marginTop: 12,
  },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 16 },

  fieldLabel: {
    fontSize: 12, fontWeight: "600", color: Colors.placeholder,
    textTransform: "uppercase", marginBottom: 6, marginTop: 16,
  },
  optional: { fontSize: 11, color: Colors.placeholder, fontWeight: "400", textTransform: "none" },
  input: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 12,
    paddingHorizontal: 14, height: 48, fontSize: 14,
    color: Colors.foreground, backgroundColor: Colors.muted,
  },
  statesPickerBtn: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1, borderColor: Colors.border, borderRadius: 12,
    paddingHorizontal: 14, height: 48, backgroundColor: Colors.muted, gap: 8,
  },
  statesPickerText: { flex: 1, fontSize: 14, color: Colors.foreground },
  statesPickerPlaceholder: { color: Colors.placeholder },
  hint: { fontSize: 11, color: Colors.subtle, marginTop: 4 },
  errorBox: {
    marginTop: 12, backgroundColor: Colors.errorLight,
    borderRadius: 10, padding: 12, borderWidth: 1, borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: { marginTop: 20 },

  searchRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: Colors.borderFaint,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground, height: 36 },
  selectedCount: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  stateRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 13,
  },
  stateLabel: { fontSize: 14, color: Colors.foreground },
  checkbox: {
    width: 20, height: 20, borderRadius: 5, borderWidth: 1.5,
    borderColor: Colors.border, alignItems: "center", justifyContent: "center",
  },
  radio: {
    width: 20, height: 20, borderRadius: 10, borderWidth: 1.5,
    borderColor: Colors.border, alignItems: "center", justifyContent: "center",
  },
  checkboxChecked: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  sep: { height: 1, backgroundColor: Colors.borderFaint },
  emptySearch: { textAlign: "center", padding: 32, fontSize: 13, color: Colors.placeholder },
  pickerFooter: {
    flexDirection: "row", gap: 12, padding: 16,
    borderTopWidth: 1, borderTopColor: Colors.borderFaint,
  },
  cancelBtn: {
    flex: 1, height: 48, borderRadius: 12, borderWidth: 1,
    borderColor: Colors.border, alignItems: "center", justifyContent: "center",
  },
  cancelBtnText: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  confirmBtn: {
    flex: 1, height: 48, borderRadius: 12,
    backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center",
  },
  confirmBtnText: { fontSize: 15, fontWeight: "600", color: "#fff" },
});
