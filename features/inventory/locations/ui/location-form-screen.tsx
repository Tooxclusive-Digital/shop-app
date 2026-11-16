import { useOneLocation } from "@/shared/hooks/use-one-location";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Toggle } from "@/shared/ui/toggle";
import { useMemo, useState } from "react";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import {
  useCreateLocation,
  useUpdateLocation,
  useGetLocations,
  codeify,
} from "../hooks/use-locations";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { InventoryLocation, LocationPayload } from "../types/location.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

const TYPES = [
  { value: "warehouse" as const, label: "Warehouse", icon: "box" },
  { value: "retail" as const, label: "Retail", icon: "shopping-bag" },
];

type Props = {
  /** Omit to create; pass an id to edit. */
  locationId?: string;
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
  // A new warehouse ships online orders and a new shop doesn't, as the
  // backend defaults; picking the type sets it.
  fulfillsOnlineOrders: true,
};

/**
 * Resolves the record before the form mounts, so the form can seed its
 * state from it rather than syncing twelve fields in on open.
 */
export function LocationFormScreen({ locationId }: Props) {
  const isEdit = !!locationId;
  const { data: locations = [], isLoading } = useGetLocations();
  const location = useMemo(
    () => (isEdit ? locations.find((l: InventoryLocation) => l.id === locationId) : undefined),
    [locations, locationId, isEdit],
  );

  if (isEdit && !location) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        <WashHeader title="Location" onBack={() => router.back()} />
        <View style={styles.placeholder}>
          {isLoading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <Text style={styles.placeholderText}>
              That location no longer exists.
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return <LocationForm locationId={locationId} location={location} />;
}

function LocationForm({
  locationId,
  location,
}: {
  locationId?: string;
  location?: InventoryLocation;
}) {
  const contentWidth = useContentWidth();
  const onClose = () => router.back();
  const { activeStoreId } = useStoreScope();
  const isEdit = !!locationId;
  const createMutation = useCreateLocation();
  // Adding a second location brings location names back across the app
  // (docs/simple-by-default): say so once, as it happens.
  const wasOneLocation = useOneLocation();
  const updateMutation = useUpdateLocation(locationId ?? "");

  // Seeded from the record rather than synced in by an effect — the
  // screen only mounts once it is loaded.
  const [form, setForm] = useState(
    location
      ? {
          name: location.name ?? "",
          type: location.type ?? ("warehouse" as const),
          addressLine1: location.addressLine1 ?? "",
          addressLine2: location.addressLine2 ?? "",
          city: location.city ?? "",
          region: location.region ?? "",
          postalCode: location.postalCode ?? "",
          country: location.country ?? "",
          isActive: location.isActive ?? true,
          fulfillsOnlineOrders:
            location.fulfillsOnlineOrders ?? location.type === "warehouse",
        }
      : EMPTY,
  );
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof typeof EMPTY, value: any) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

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
      fulfillsOnlineOrders: form.fulfillsOnlineOrders,
      ...(!isEdit && { storeId: activeStoreId }),
    };

    try {
      if (isEdit) {
        await updateMutation.mutateAsync(payload);
      } else {
        await createMutation.mutateAsync(payload);
        if (wasOneLocation) {
          Alert.alert(
            "You now have 2 locations",
            "Orders, stock and the top of each screen now say which location they're at, and Transfers is in More, under Stock.",
          );
        }
      }
      onClose();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ?? "Could not save location — please try again.",
      );
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title={isEdit ? "Edit location" : "New location"}
          onBack={onClose}
        />

      <KeyboardAwareScrollView
        style={styles.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Name */}
        <Text style={styles.label}>Name<RequiredMark /></Text>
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
              onPress={() => {
                set("type", t.value);
                set("fulfillsOnlineOrders", t.value === "warehouse");
              }}
            >
              <Feather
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
          <Toggle
            value={form.isActive}
            onValueChange={(v) => set("isActive", v)}
            thumbColor="#fff"
          />
        </View>

        {/* As admin #137: online orders ship from the best location for
            the customer's state (backend #174). */}
        <View style={styles.toggleRow}>
          <View style={styles.toggleText}>
            <Text style={styles.toggleLabel}>Online orders</Text>
            <Text style={styles.toggleSub}>
              Fulfil online orders from this location. An online order ships
              from a location in the customer&apos;s state that has everything
              in it, otherwise from your warehouse. Set the state above so
              orders can be matched.
            </Text>
          </View>
          <Toggle
            value={form.fulfillsOnlineOrders}
            onValueChange={(v) => set("fulfillsOnlineOrders", v)}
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
      </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  flex: { flex: 1 },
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
  headerTitle: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 16 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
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
    fontSize: 14,
    fontWeight: "600",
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
  toggleText: { flex: 1, minWidth: 0, marginRight: 12 },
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
