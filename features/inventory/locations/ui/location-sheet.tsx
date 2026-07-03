import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import {
  useCreateLocation,
  useUpdateLocation,
  codeify,
} from "../hooks/use-locations";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { InventoryLocation, LocationPayload } from "../types/location.type";

const TYPES = [
  { value: "warehouse" as const, label: "Warehouse", icon: "cube-outline" },
  { value: "retail" as const, label: "Retail", icon: "storefront-outline" },
];

type Props = {
  open: boolean;
  onClose: () => void;
  location?: InventoryLocation | null; // null = create, set = edit
};

const EMPTY = {
  name: "",
  type: "warehouse" as "warehouse" | "retail",
  addressLine1: "",
  addressLine2: "",
  city: "",
  region: "",
  postalCode: "",
  country: "",
  isActive: true,
};

export function LocationSheet({ open, onClose, location }: Props) {
  const { activeStoreId } = useStoreScope();
  const isEdit = Boolean(location);
  const createMutation = useCreateLocation();
  const updateMutation = useUpdateLocation(location?.id ?? "");

  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof typeof EMPTY, value: any) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  useEffect(() => {
    if (open) {
      if (location) {
        setForm({
          name: location.name ?? "",
          type: location.type ?? "warehouse",
          addressLine1: location.addressLine1 ?? "",
          addressLine2: location.addressLine2 ?? "",
          city: location.city ?? "",
          region: location.region ?? "",
          postalCode: location.postalCode ?? "",
          country: location.country ?? "",
          isActive: location.isActive ?? true,
        });
      } else {
        setForm(EMPTY);
      }
      setError(null);
    }
  }, [open, location]);

  const autoCode = codeify(form.name);

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError("Name is required");
      return;
    }
    setError(null);

    const payload: LocationPayload = {
      name: form.name.trim(),
      code: autoCode || undefined,
      type: form.type,
      addressLine1: form.addressLine1.trim() || null,
      addressLine2: form.addressLine2.trim() || null,
      city: form.city.trim() || null,
      region: form.region.trim() || null,
      postalCode: form.postalCode.trim() || null,
      country: form.country.trim() || null,
      isActive: form.isActive,
      ...(!isEdit && { storeId: activeStoreId }),
    };

    try {
      if (isEdit) {
        await updateMutation.mutateAsync(payload);
      } else {
        await createMutation.mutateAsync(payload);
      }
      onClose();
    } catch (e: any) {
      setError(
        e?.response?.data?.message ?? e?.message ?? "Failed to save location",
      );
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.sheet}
      >
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {isEdit ? "Edit Location" : "New Location"}
          </Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Name */}
          <Text style={styles.label}>Name *</Text>
          <TextInput
            style={styles.input}
            value={form.name}
            onChangeText={(v) => set("name", v)}
            placeholder="Main Warehouse"
            placeholderTextColor={Colors.placeholder}
            autoCapitalize="words"
          />

          {/* Auto code preview */}
          {form.name.trim().length > 0 && (
            <Text style={styles.codePreview}>Code: {autoCode || "—"}</Text>
          )}

          {/* Type */}
          <Text style={styles.label}>Type</Text>
          <View style={styles.typeRow}>
            {TYPES.map((t) => (
              <Pressable
                key={t.value}
                style={[
                  styles.typeBtn,
                  form.type === t.value && styles.typeBtnActive,
                ]}
                onPress={() => set("type", t.value)}
              >
                <Ionicons
                  name={t.icon as any}
                  size={18}
                  color={
                    form.type === t.value ? Colors.primary : Colors.placeholder
                  }
                />
                <Text
                  style={[
                    styles.typeBtnText,
                    form.type === t.value && styles.typeBtnTextActive,
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Address */}
          <Text style={styles.sectionHeading}>Address</Text>

          <Text style={styles.label}>Line 1</Text>
          <TextInput
            style={styles.input}
            value={form.addressLine1}
            onChangeText={(v) => set("addressLine1", v)}
            placeholder="123 Industrial Way"
            placeholderTextColor={Colors.placeholder}
          />

          <Text style={styles.label}>Line 2</Text>
          <TextInput
            style={styles.input}
            value={form.addressLine2}
            onChangeText={(v) => set("addressLine2", v)}
            placeholder="Suite 4B (optional)"
            placeholderTextColor={Colors.placeholder}
          />

          <View style={styles.row}>
            <View style={styles.rowField}>
              <Text style={styles.label}>City</Text>
              <TextInput
                style={styles.input}
                value={form.city}
                onChangeText={(v) => set("city", v)}
                placeholder="Lagos"
                placeholderTextColor={Colors.placeholder}
              />
            </View>
            <View style={styles.rowField}>
              <Text style={styles.label}>State / Region</Text>
              <TextInput
                style={styles.input}
                value={form.region}
                onChangeText={(v) => set("region", v)}
                placeholder="Lagos"
                placeholderTextColor={Colors.placeholder}
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.rowField}>
              <Text style={styles.label}>Postal Code</Text>
              <TextInput
                style={styles.input}
                value={form.postalCode}
                onChangeText={(v) => set("postalCode", v)}
                placeholder="100001"
                placeholderTextColor={Colors.placeholder}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.rowField}>
              <Text style={styles.label}>Country</Text>
              <TextInput
                style={styles.input}
                value={form.country}
                onChangeText={(v) => set("country", v)}
                placeholder="Nigeria"
                placeholderTextColor={Colors.placeholder}
              />
            </View>
          </View>

          {/* Active toggle */}
          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.toggleLabel}>Active</Text>
              <Text style={styles.toggleSub}>
                Location is available for stock
              </Text>
            </View>
            <Switch
              value={form.isActive}
              onValueChange={(v) => set("isActive", v)}
              trackColor={{ false: Colors.border, true: Colors.primary }}
              thumbColor="#fff"
            />
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button
            onPress={handleSubmit}
            loading={isPending}
            style={styles.submitBtn}
          >
            {isEdit ? "Save Changes" : "Create Location"}
          </Button>

          <View style={{ height: 32 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "92%",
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
  headerTitle: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  body: { padding: 16 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.3,
    marginBottom: 6,
    marginTop: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
  codePreview: {
    fontSize: 11,
    color: Colors.placeholder,
    marginTop: 4,
    fontFamily: "monospace",
  },
  typeRow: { flexDirection: "row", gap: 10 },
  typeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  typeBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  typeBtnText: { fontSize: 13, fontWeight: "600", color: Colors.placeholder },
  typeBtnTextActive: { color: Colors.primary },
  sectionHeading: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.foreground,
    marginTop: 20,
    marginBottom: 2,
  },
  row: { flexDirection: "row", gap: 10 },
  rowField: { flex: 1 },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 20,
    padding: 14,
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toggleLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  toggleSub: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  errorBox: {
    marginTop: 14,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: { marginTop: 20 },
});
