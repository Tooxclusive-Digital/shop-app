import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { Toggle } from "@/shared/ui/toggle";
import { useState, useMemo } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import {
  useGetPickupLocations,
  useCreatePickupLocation,
  useUpdatePickupLocation,
} from "../hooks/use-pickup-locations";
import { Feather } from "@expo/vector-icons";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { PickupLocation } from "../types/pickup-location.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type Props = {
  /** Omit to create; pass an id to edit. */
  pickupLocationId?: string;
};

/**
 * Resolves the record before the form mounts.
 *
 * Also takes ownership of its own mutations: as a sheet it received an
 * onSubmit from the list screen, which had to hold `mode` and `selected`
 * state purely to decide what that callback did.
 */
export function PickupLocationFormScreen({ pickupLocationId }: Props) {
  const isEdit = !!pickupLocationId;
  const { data: pickupLocations = [], isLoading } = useGetPickupLocations();
  const initialValues = useMemo(
    () =>
      isEdit
        ? pickupLocations.find(
            (l: PickupLocation) => l.id === pickupLocationId,
          )
        : undefined,
    [pickupLocations, pickupLocationId, isEdit],
  );

  if (isEdit && !initialValues) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        <WashHeader title="Pickup location" onBack={() => router.back()} />
        <View style={styles.placeholder}>
          {isLoading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <Text style={styles.placeholderText}>
              That pickup location no longer exists.
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <PickupLocationForm
      pickupLocationId={pickupLocationId}
      initialValues={initialValues}
    />
  );
}

function PickupLocationForm({
  pickupLocationId,
  initialValues,
}: {
  pickupLocationId?: string;
  initialValues?: PickupLocation;
}) {
  const contentWidth = useContentWidth();
  const onClose = () => router.back();
  const mode: "create" | "edit" = pickupLocationId ? "edit" : "create";
  const createMut = useCreatePickupLocation();
  const updateMut = useUpdatePickupLocation();
  const isSubmitting = createMut.isPending || updateMut.isPending;

  const onSubmit = async (values: any) => {
    if (pickupLocationId) {
      await updateMut.mutateAsync({ id: pickupLocationId, input: values });
    } else {
      await createMut.mutateAsync(values);
    }
  };

  const { activeStoreId } = useStoreScope();
  const { data: locations = [] } = useGetStoreLocations(activeStoreId);

  // Seeded from the record rather than synced in by an effect.
  const [name, setName] = useState(initialValues?.name ?? "");
  const [inventoryLocationId, setInventoryLocationId] = useState(
    initialValues?.inventoryLocationId ?? "",
  );
  const [isActive, setIsActive] = useState(
    initialValues ? Boolean(initialValues.isActive) : true,
  );
  const [instructions, setInstructions] = useState(
    initialValues?.instructions ?? "",
  );
  const [address1, setAddress1] = useState(initialValues?.address1 ?? "");
  const [address2, setAddress2] = useState(initialValues?.address2 ?? "");
  const [state, setState] = useState(initialValues?.state ?? "");
  const [error, setError] = useState<string | null>(null);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);

  const locationOptions = useMemo(() => {
    return [...locations]
      .filter((l: any) => l.isActive)
      .sort((a: any, b: any) => {
        if (a.type === "warehouse" && b.type !== "warehouse") return -1;
        if (b.type === "warehouse" && a.type !== "warehouse") return 1;
        if (a.isPrimary && !b.isPrimary) return -1;
        if (b.isPrimary && !a.isPrimary) return 1;
        return (a.name ?? "").localeCompare(b.name ?? "");
      });
  }, [locations]);

  // Default the picker to the first option once the list arrives. Unlike
  // the effect this replaced, it seeds a single empty field from data
  // that is still loading rather than syncing a whole record, and it
  // never overwrites a choice the merchant has already made.
  const [pickedDefault, setPickedDefault] = useState(false);
  if (
    !pickedDefault &&
    !inventoryLocationId &&
    locationOptions.length > 0 &&
    mode === "create"
  ) {
    setPickedDefault(true);
    setInventoryLocationId(locationOptions[0].locationId);
  }

  const selectedLocation = locationOptions.find(
    (l: any) => l.locationId === inventoryLocationId,
  );

  const handleSave = async () => {
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    if (!address1.trim()) {
      setError("Pickup address is required");
      return;
    }
    if (!state) {
      setError("State is required");
      return;
    }
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        inventoryLocationId: inventoryLocationId || null,
        isActive,
        instructions: instructions.trim() || null,
        address1: address1.trim(),
        address2: address2.trim() || null,
        state,
        storeId: activeStoreId,
      });
      onClose();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ??
          "Could not save pickup location — please try again.",
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title={
            mode === "edit" ? "Edit Pickup Location" : "Add Pickup Location"
          }
          onBack={onClose}
        />


          <KeyboardAwareScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Name<RequiredMark /></Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Lekki"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />

            <Text style={styles.label}>Inventory Origin</Text>
            <Pressable
              style={styles.selectBtn}
              onPress={() => setLocationPickerOpen(true)}
            >
              <Text
                style={[
                  styles.selectBtnText,
                  !inventoryLocationId && styles.selectBtnPlaceholder,
                ]}
              >
                {selectedLocation?.name ?? "Select location"}
              </Text>
              <Feather
                name="chevron-right"
                size={16}
                color={Colors.placeholder}
              />
            </Pressable>

            <Text style={styles.sectionTitle}>Pickup Address</Text>

            <Text style={styles.label}>Address Line 1<RequiredMark /></Text>
            <TextInput
              style={styles.input}
              value={address1}
              onChangeText={setAddress1}
              placeholder="Full pickup address (store, street, landmark...)"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="sentences"
            />

            <Text style={styles.label}>Address Line 2</Text>
            <TextInput
              style={styles.input}
              value={address2}
              onChangeText={setAddress2}
              placeholder="Suite, floor, additional directions"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="sentences"
            />

            <Text style={styles.label}>State<RequiredMark /></Text>
            <TextInput
              style={styles.input}
              value={state}
              onChangeText={setState}
              placeholder="e.g. Lagos"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />

            <Text style={styles.label}>Instructions (optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={instructions}
              onChangeText={setInstructions}
              placeholder="Any special pickup instructions..."
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="sentences"
              multiline
              numberOfLines={3}
            />

            {/* Active toggle */}
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchLabel}>Active</Text>
                <Text style={styles.switchDesc}>
                  Allow customers to select this pickup location
                </Text>
              </View>
              <Toggle
                value={isActive}
                onValueChange={setIsActive}
                thumbColor="#fff"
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
              {mode === "edit" ? "Save Changes" : "Create Pickup Location"}
            </Button>

            <View style={{ height: 40 }} />
          </KeyboardAwareScrollView>
      </View>

      {/* An ordinary sheet now, rather than the form swapping its whole
          body for a picker — a screen can put one modal over itself. */}
      <SheetModal
        visible={locationPickerOpen}
        onClose={() => setLocationPickerOpen(false)}
        padded={false}
        sheetStyle={{ maxHeight: "70%" }}
      >
          <View style={styles.header}>
            <Text style={styles.title}>Select Origin</Text>
            <Pressable onPress={() => setLocationPickerOpen(false)} hitSlop={8}>
              <Feather name="x" size={22} color={Colors.placeholder} />
            </Pressable>
          </View>
          <FlatList
            data={locationOptions}
            keyExtractor={(l: any) => l.locationId}
            renderItem={({ item: l }: any) => (
              <Pressable
                style={[
                  styles.pickerRow,
                  inventoryLocationId === l.locationId &&
                    styles.pickerRowActive,
                ]}
                onPress={() => {
                  setInventoryLocationId(l.locationId);
                  setLocationPickerOpen(false);
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.pickerRowText,
                      inventoryLocationId === l.locationId &&
                        styles.pickerRowTextActive,
                    ]}
                  >
                    {l.name}
                  </Text>
                  <Text style={styles.pickerRowSub}>{l.type}</Text>
                </View>
                {inventoryLocationId === l.locationId && (
                  <Feather name="check" size={18} color={Colors.primary} />
                )}
              </Pressable>
            )}
            ListFooterComponent={<View style={{ height: 40 }} />}
          />
      </SheetModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  branchInner: { maxHeight: "100%" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  backBtn: { padding: 4 },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 16 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginTop: 20,
    marginBottom: 4,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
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
  textArea: {
    height: 80,
    paddingTop: 12,
    textAlignVertical: "top",
  },
  selectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    backgroundColor: Colors.muted,
  },
  selectBtnText: { fontSize: 14, color: Colors.foreground },
  selectBtnPlaceholder: { color: Colors.placeholder },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    padding: 14,
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  switchLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  switchDesc: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  pickerRowActive: { backgroundColor: Colors.primaryLight },
  pickerRowText: { fontSize: 15, color: Colors.foreground },
  pickerRowTextActive: { color: Colors.primary, fontWeight: "600" },
  pickerRowSub: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  errorBox: {
    marginTop: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: { marginTop: 20 },
});
