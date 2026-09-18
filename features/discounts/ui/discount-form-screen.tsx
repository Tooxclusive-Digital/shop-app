import { useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { Toggle } from "@/shared/ui/toggle";
import { DateField } from "@/shared/ui/date-field";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  useGetDiscountCodes,
  useCreateDiscountCode,
  useUpdateDiscountCode,
} from "../hooks/use-discounts";
import type {
  DiscountCode,
  DiscountType,
  DiscountEligibility,
} from "../types/discount.type";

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

/**
 * Resolves the record before the form mounts, so the form can seed its
 * state from it rather than syncing a dozen fields in on open.
 */
export function DiscountFormScreen({ discountId }: { discountId?: string }) {
  const isEdit = !!discountId;
  const { activeStoreId } = useStoreScope();
  const { data, isLoading } = useGetDiscountCodes(activeStoreId, "all");

  const discount = useMemo(
    () =>
      isEdit
        ? (data ?? []).find((d: DiscountCode) => d.id === discountId)
        : undefined,
    [data, discountId, isEdit],
  );

  if (isEdit && !discount) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        <WashHeader title="Discount" onBack={() => router.back()} />
        <View style={styles.placeholder}>
          {isLoading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <Text style={styles.placeholderText}>
              That discount no longer exists.
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return <DiscountFormBody discountId={discountId} initialValues={discount} />;
}

function DiscountFormBody({
  discountId,
  initialValues,
}: {
  discountId?: string;
  initialValues?: DiscountCode;
}) {
  const contentWidth = useContentWidth();
  const onClose = () => router.back();
  const mode: "create" | "edit" = discountId ? "edit" : "create";

  const { mutateAsync: create, isPending: creating } = useCreateDiscountCode();
  const { mutateAsync: update, isPending: updating } = useUpdateDiscountCode();
  const isSubmitting = creating || updating;

  // Seeded from the record rather than synced in by an effect — the
  // screen only mounts once it is loaded.
  const [form, setForm] = useState<DiscountForm>(
    initialValues
      ? {
          code: initialValues.code,
          description: initialValues.description ?? "",
          type: initialValues.type,
          value:
            initialValues.value != null ? String(initialValues.value) : "",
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
          usageLimitPerCustomer:
            initialValues.usageLimitPerCustomer != null
              ? String(initialValues.usageLimitPerCustomer)
              : "",
          eligibility: initialValues.eligibility,
          startsAt: initialValues.startsAt ?? "",
          endsAt: initialValues.endsAt ?? "",
          isActive: initialValues.isActive,
        }
      : EMPTY_FORM,
  );
  const [error, setError] = useState<string | null>(null);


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
      if (discountId) await update({ id: discountId, ...payload });
      else await create(payload);
      onClose();
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Failed to save");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title={mode === "edit" ? "Edit Discount" : "New Discount"}
          onBack={onClose}
        />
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
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: 11, color: Colors.subtle, marginTop: 2 },
  inputMono: { fontFamily: "monospace" },
  row2: { flexDirection: "row", gap: 12 },
  row2Col: { flex: 1 },
  switchLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  switchLabelWrap: { flex: 1, gap: 2 },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 20,
    gap: 12,
  },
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
  typeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  body: { padding: 16 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 16,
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
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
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
  optional: {
    fontSize: 11,
    color: Colors.placeholder,
    fontWeight: "400",
    textTransform: "none",
  },
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 24,
  },
  placeholderText: {
    fontSize: 14,
    color: Colors.foregroundMuted,
    textAlign: "center",
  },
});
