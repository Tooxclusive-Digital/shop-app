import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { SwitchRow } from "@/shared/ui/switch-row";
import { BottomActionBar } from "@/shared/ui/bottom-action-bar";
import { ActionMenuSheet } from "@/shared/ui/action-menu-sheet";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { NIGERIA_STATES } from "@/shared/constants/nigeria-states";
import { useShippingPermissions } from "@/features/shipping/hooks/use-shipping-permissions";
import {
  useGetShippingOptions,
  useCreateShippingOption,
  useUpdateShippingOption,
  useDeleteShippingOption,
  type ShippingOption,
} from "../hooks/use-shipping-options";
import {
  EMPTY_BAND,
  MAX_WEIGHT_BANDS,
  countryFor,
  emptyFormValues,
  homeCountryFromCurrency,
  toFormValues,
  toInput,
  validate,
  type OptionFormValues,
} from "../lib/shipping-option-form";

/**
 * Add or edit a shipping option, as admin's form: where it delivers,
 * whether it's a flat fee or priced by the order's weight (bands of "up
 * to N kg"), free delivery over an order amount, and whether shoppers
 * can pick it. A page, not a sheet: with weight bands it scrolls.
 */
export function ShippingOptionFormScreen({ optionId }: { optionId?: string }) {
  const { data: options = [], isLoading } = useGetShippingOptions();
  const option = optionId ? options.find((o) => o.id === optionId) : null;

  if (optionId && (isLoading || !option)) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <WashHeader title="Shipping option" />
        {isLoading ? (
          <ActivityIndicator color={Colors.primary} style={styles.loading} />
        ) : (
          <Text style={styles.missing}>This shipping option was removed.</Text>
        )}
      </SafeAreaView>
    );
  }

  // Keyed so switching option remounts with that option's values.
  return <OptionForm key={option?.id ?? "new"} option={option ?? null} />;
}

function OptionForm({ option }: { option: ShippingOption | null }) {
  const contentWidth = useContentWidth();
  const { activeStoreCurrency } = useStoreScope();
  const currency = activeStoreCurrency ?? "NGN";
  const homeCountry = homeCountryFromCurrency(currency);
  const { permissions } = useAuthPermissions();
  const { canUpdate, canDelete } = useShippingPermissions(permissions);
  const create = useCreateShippingOption();
  const update = useUpdateShippingOption();
  const remove = useDeleteShippingOption();

  const isEdit = !!option;
  const editable = !isEdit || canUpdate;
  const [v, setV] = useState<OptionFormValues>(() =>
    option ? toFormValues(option) : emptyFormValues(),
  );
  const [error, setError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const set = <K extends keyof OptionFormValues>(
    key: K,
    value: OptionFormValues[K],
  ) => {
    setV((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };
  const setBand = (i: number, patch: Partial<OptionFormValues["bands"][0]>) =>
    set(
      "bands",
      v.bands.map((b, j) => (j === i ? { ...b, ...patch } : b)),
    );

  const bandCount = v.bands.length + (v.hasHeavierBand ? 1 : 0);
  const heaviestKg = Math.max(
    0,
    ...v.bands.map((b) => Number(b.maxKg)).filter((n) => n > 0),
  );

  const save = async () => {
    const problem = validate(v);
    if (problem) return setError(problem);
    const input = toInput(
      v,
      countryFor(v.regions, option?.countryCode, homeCountry),
    );
    try {
      if (option) await update.mutateAsync({ id: option.id, ...input });
      else await create.mutateAsync(input);
      router.back();
    } catch (e) {
      setError(getApiErrorMessage(e) ?? "That didn't save. Try again.");
    }
  };

  const confirmDelete = () => {
    if (!option) return;
    const run = async () => {
      try {
        await remove.mutateAsync(option.id);
        router.back();
      } catch (e) {
        Alert.alert(
          "Not deleted",
          getApiErrorMessage(e) ?? "Could not delete this option.",
        );
      }
    };
    const message = `Delete "${option.name}"? Shoppers won't see it at checkout.`;
    if (Platform.OS === "web") {
      if (window.confirm(message)) run();
      return;
    }
    Alert.alert("Delete shipping option", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: run },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <WashHeader
          title={isEdit ? "Shipping option" : "New shipping option"}
          right={
            isEdit && canDelete ? (
              <Pressable
                style={styles.moreBtn}
                onPress={() => setMenuOpen(true)}
                hitSlop={8}
                accessibilityLabel="More actions"
              >
                <Feather
                  name="more-horizontal"
                  size={22}
                  color={Colors.foreground}
                />
              </Pressable>
            ) : undefined
          }
        />

        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.field}>
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              value={v.name}
              onChangeText={(t) => set("name", t)}
              placeholder="e.g. Lagos Island, Nationwide"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
              editable={editable}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Delivers to</Text>
            <RegionsInput
              value={v.regions}
              onChange={(r) => set("regions", r)}
              suggestions={homeCountry === "NG" ? NIGERIA_STATES : []}
              editable={editable}
            />
            <Text style={styles.hint}>
              {v.regions.length === 0
                ? "No regions picked, so shoppers in every state see this option. Add regions to limit it."
                : "Shoppers see this option when the state they enter at checkout is on this list."}
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>How do you charge for delivery?</Text>
            <SegmentedTabs
              variant="segmented"
              tabs={[
                { label: "Flat fee", value: "flat" as const },
                { label: "By weight", value: "weight" as const },
              ]}
              value={v.pricingMode}
              onChange={(m) => editable && set("pricingMode", m)}
            />
            <Text style={styles.hint}>
              {v.pricingMode === "flat"
                ? "Same fee for every order."
                : "Heavier orders cost more."}
            </Text>
          </View>

          {v.pricingMode === "flat" ? (
            <View style={styles.field}>
              <Text style={styles.label}>Delivery fee ({currency})</Text>
              <TextInput
                style={styles.input}
                value={v.price}
                onChangeText={(t) => set("price", t)}
                placeholder="0.00"
                placeholderTextColor={Colors.placeholder}
                keyboardType="decimal-pad"
                editable={editable}
              />
            </View>
          ) : (
            <View style={styles.field}>
              <View style={styles.bandHead}>
                <Text style={[styles.label, styles.bandCol]}>Order weight</Text>
                <Text style={[styles.label, styles.bandCol]}>
                  Delivery fee ({currency})
                </Text>
                <View style={styles.bandX} />
              </View>

              {v.bands.map((b, i) => (
                <View key={i} style={styles.bandRow}>
                  <View style={[styles.input, styles.bandCol, styles.kgBox]}>
                    <Text style={styles.affix}>Up to</Text>
                    <TextInput
                      style={styles.kgInput}
                      value={b.maxKg}
                      onChangeText={(t) => setBand(i, { maxKg: t })}
                      placeholder="2"
                      placeholderTextColor={Colors.placeholder}
                      keyboardType="decimal-pad"
                      accessibilityLabel={`Band ${i + 1} weight limit in kg`}
                      editable={editable}
                    />
                    <Text style={styles.affix}>kg</Text>
                  </View>
                  <TextInput
                    style={[styles.input, styles.bandCol]}
                    value={b.amount}
                    onChangeText={(t) => setBand(i, { amount: t })}
                    placeholder="0.00"
                    placeholderTextColor={Colors.placeholder}
                    keyboardType="decimal-pad"
                    accessibilityLabel={`Band ${i + 1} delivery fee`}
                    editable={editable}
                  />
                  <Pressable
                    style={styles.bandX}
                    onPress={() =>
                      set(
                        "bands",
                        v.bands.filter((_, j) => j !== i),
                      )
                    }
                    disabled={!editable}
                    hitSlop={6}
                    accessibilityLabel={`Remove band ${i + 1}`}
                  >
                    <Feather name="x" size={18} color={Colors.placeholder} />
                  </Pressable>
                </View>
              ))}

              {v.hasHeavierBand && (
                <View style={styles.bandRow}>
                  <View style={[styles.input, styles.bandCol, styles.heavier]}>
                    <Text style={styles.affix}>
                      {heaviestKg > 0 ? `Over ${heaviestKg} kg` : "Any weight"}
                    </Text>
                  </View>
                  <TextInput
                    style={[styles.input, styles.bandCol]}
                    value={v.heavierAmount}
                    onChangeText={(t) => set("heavierAmount", t)}
                    placeholder="0.00"
                    placeholderTextColor={Colors.placeholder}
                    keyboardType="decimal-pad"
                    accessibilityLabel="Delivery fee for heavier orders"
                    editable={editable}
                  />
                  <Pressable
                    style={styles.bandX}
                    onPress={() => set("hasHeavierBand", false)}
                    disabled={!editable}
                    hitSlop={6}
                    accessibilityLabel="Remove the fee for heavier orders"
                  >
                    <Feather name="x" size={18} color={Colors.placeholder} />
                  </Pressable>
                </View>
              )}

              {editable && (
                <View style={styles.bandLinks}>
                  {bandCount < MAX_WEIGHT_BANDS && (
                    <Pressable
                      onPress={() => set("bands", [...v.bands, EMPTY_BAND])}
                      hitSlop={6}
                    >
                      <Text style={styles.link}>Add a weight band</Text>
                    </Pressable>
                  )}
                  {!v.hasHeavierBand && bandCount < MAX_WEIGHT_BANDS && (
                    <Pressable
                      onPress={() => set("hasHeavierBand", true)}
                      hitSlop={6}
                    >
                      <Text style={styles.link}>
                        Add a fee for heavier orders
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}

              {!v.hasHeavierBand && (
                <Text style={styles.warn}>
                  {heaviestKg > 0
                    ? `Customers can't pick this option if their order is over ${heaviestKg} kg.`
                    : "Customers can't pick this option if their order is too heavy."}
                </Text>
              )}
              <Text style={styles.hint}>
                Uses the weight set on each product variant, multiplied by
                quantity. Products without a weight count as 0 kg.
              </Text>
            </View>
          )}

          <View>
            <SwitchRow
              label="Free delivery on bigger orders"
              hint="Waive this fee once the order reaches an amount you set."
              value={v.freeShippingEnabled}
              onValueChange={(on) => set("freeShippingEnabled", on)}
              disabled={!editable}
              last={!v.freeShippingEnabled}
            />
            {v.freeShippingEnabled && (
              <View style={[styles.field, styles.thresholdField]}>
                <Text style={styles.label}>
                  Free when the order is at least ({currency})
                </Text>
                <TextInput
                  style={styles.input}
                  value={v.freeShippingThreshold}
                  onChangeText={(t) => set("freeShippingThreshold", t)}
                  placeholder="200000"
                  placeholderTextColor={Colors.placeholder}
                  keyboardType="decimal-pad"
                  editable={editable}
                />
                <Text style={styles.hint}>
                  Counts the items in the cart after discounts, not the
                  delivery fee.
                </Text>
              </View>
            )}
            <SwitchRow
              label="Active"
              hint="Shoppers can pick this option at checkout."
              value={v.isActive}
              onValueChange={(on) => set("isActive", on)}
              disabled={!editable}
              last
            />
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </KeyboardAwareScrollView>

        {editable && (
          <BottomActionBar
            primary={{
              label: isEdit ? "Save changes" : "Add option",
              onPress: save,
              loading: create.isPending || update.isPending,
            }}
          />
        )}

        {option && (
          <ActionMenuSheet
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            title={option.name}
            items={[
              {
                label: "Delete shipping option",
                icon: "trash-2",
                destructive: true,
                onPress: confirmDelete,
              },
            ]}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

/**
 * The regions an option delivers to, as tags. Type a name and press
 * return (or a comma) to add it; for a Nigerian store, matching states
 * are offered as you type.
 */
function RegionsInput({
  value,
  onChange,
  suggestions,
  editable,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  suggestions: readonly string[];
  editable: boolean;
}) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const region = raw.trim();
    if (region && !value.some((r) => r.toLowerCase() === region.toLowerCase())) {
      onChange([...value, region]);
    }
    setDraft("");
  };
  const q = draft.trim().toLowerCase();
  const matches = q
    ? suggestions
        .filter(
          (s) =>
            s.toLowerCase().includes(q) &&
            !value.some((r) => r.toLowerCase() === s.toLowerCase()),
        )
        .slice(0, 5)
    : [];

  return (
    <View>
      {value.length > 0 && (
        <View style={styles.tags}>
          {value.map((region) => (
            <View key={region} style={styles.tag}>
              <Text style={styles.tagText}>{region}</Text>
              {editable && (
                <Pressable
                  onPress={() => onChange(value.filter((r) => r !== region))}
                  hitSlop={8}
                  accessibilityLabel={`Remove ${region}`}
                >
                  <Feather name="x" size={14} color={Colors.foregroundMuted} />
                </Pressable>
              )}
            </View>
          ))}
        </View>
      )}
      {editable && (
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={(t) => {
            // A comma adds what's typed, as people type a list.
            if (t.endsWith(",")) return add(t.slice(0, -1));
            setDraft(t);
          }}
          onSubmitEditing={() => add(draft)}
          onBlur={() => add(draft)}
          placeholder="e.g. Lagos, Ogun, Oyo"
          placeholderTextColor={Colors.placeholder}
          autoCapitalize="words"
          returnKeyType="done"
          accessibilityLabel="Add a region"
        />
      )}
      {matches.length > 0 && (
        <View style={styles.suggestions}>
          {matches.map((m) => (
            <Pressable
              key={m}
              style={({ pressed }) => [
                styles.suggestion,
                pressed && styles.pressed,
              ]}
              onPress={() => add(m)}
            >
              <Text style={styles.suggestionText}>{m}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 20 },
  loading: { marginTop: 40 },
  missing: {
    marginTop: 16,
    paddingHorizontal: 16,
    fontSize: 15,
    color: Colors.foregroundMuted,
  },
  moreBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: "500", color: Colors.foregroundMuted },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
  hint: { fontSize: 13, lineHeight: 18, color: Colors.foregroundMuted },
  warn: { fontSize: 13, lineHeight: 18, color: Colors.warning },
  error: { fontSize: 14, color: Colors.error },
  link: { fontSize: 14, fontWeight: "600", color: Colors.primary },
  pressed: { opacity: 0.6 },
  bandHead: { flexDirection: "row", gap: 8, alignItems: "center" },
  bandRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  bandCol: { flex: 1, minWidth: 0 },
  bandX: { width: 28, alignItems: "center", justifyContent: "center" },
  kgBox: { flexDirection: "row", alignItems: "center", gap: 6 },
  kgInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    color: Colors.foreground,
    padding: 0,
  },
  affix: { fontSize: 14, color: Colors.foregroundMuted },
  heavier: {
    justifyContent: "center",
    borderStyle: "dashed",
    backgroundColor: Colors.muted,
  },
  bandLinks: { flexDirection: "row", flexWrap: "wrap", gap: 20, paddingTop: 2 },
  thresholdField: { paddingBottom: 12 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 10,
    paddingRight: 8,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tagText: { fontSize: 14, color: Colors.foreground },
  suggestions: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    overflow: "hidden",
  },
  suggestion: {
    minHeight: 42,
    paddingHorizontal: 12,
    justifyContent: "center",
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  suggestionText: { fontSize: 15, color: Colors.foreground },
});
