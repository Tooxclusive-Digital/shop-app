import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  FlatList,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useEffect, useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { PickupLocation } from "../types/pickup-location.type";

const NG_STATES = [
  "ABIA",
  "ADAMAWA",
  "AKWA_IBOM",
  "ANAMBRA",
  "BAUCHI",
  "BAYELSA",
  "BENUE",
  "BORNO",
  "CROSS_RIVER",
  "DELTA",
  "EBONYI",
  "EDO",
  "EKITI",
  "ENUGU",
  "FCT",
  "GOMBE",
  "IMO",
  "JIGAWA",
  "KADUNA",
  "KANO",
  "KATSINA",
  "KEBBI",
  "KOGI",
  "KWARA",
  "LAGOS",
  "NASARAWA",
  "NIGER",
  "OGUN",
  "ONDO",
  "OSUN",
  "OYO",
  "PLATEAU",
  "RIVERS",
  "SOKOTO",
  "TARABA",
  "YOBE",
  "ZAMFARA",
];

type Props = {
  open: boolean;
  onClose: () => void;
  mode: "create" | "edit";
  initialValues?: PickupLocation | null;
  onSubmit: (values: any) => Promise<void>;
  isSubmitting?: boolean;
};

export function PickupLocationSheet({
  open,
  onClose,
  mode,
  initialValues,
  onSubmit,
  isSubmitting,
}: Props) {
  const { activeStoreId } = useStoreScope();
  const { data: locations = [] } = useGetStoreLocations(activeStoreId);

  const [name, setName] = useState("");
  const [inventoryLocationId, setInventoryLocationId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [instructions, setInstructions] = useState("");
  const [address1, setAddress1] = useState("");
  const [address2, setAddress2] = useState("");
  const [state, setState] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [statePickerOpen, setStatePickerOpen] = useState(false);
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

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialValues) {
      setName(initialValues.name ?? "");
      setInventoryLocationId(initialValues.inventoryLocationId ?? "");
      setIsActive(Boolean(initialValues.isActive));
      setInstructions(initialValues.instructions ?? "");
      setAddress1(initialValues.address1 ?? "");
      setAddress2(initialValues.address2 ?? "");
      setState(initialValues.state ?? "");
    } else {
      setName("");
      setInventoryLocationId(locationOptions[0]?.locationId ?? "");
      setIsActive(true);
      setInstructions("");
      setAddress1("");
      setAddress2("");
      setState("");
    }
    setError(null);
  }, [open, mode, initialValues]);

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
      setError(e.message ?? "Failed to save pickup location");
    }
  };

  const isSubSheetOpen = statePickerOpen || locationPickerOpen;

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (isSubSheetOpen) {
          setStatePickerOpen(false);
          setLocationPickerOpen(false);
        } else onClose();
      }}
    >
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (isSubSheetOpen) {
            setStatePickerOpen(false);
            setLocationPickerOpen(false);
          } else onClose();
        }}
      />

      {/* State picker */}
      {statePickerOpen && (
        <View style={styles.pickerSheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Pressable
              onPress={() => setStatePickerOpen(false)}
              hitSlop={8}
              style={styles.backBtn}
            >
              <Ionicons name="arrow-back" size={20} color={Colors.foreground} />
            </Pressable>
            <Text style={styles.title}>Select State</Text>
            <View style={{ width: 28 }} />
          </View>
          <FlatList
            data={NG_STATES}
            keyExtractor={(s) => s}
            getItemLayout={(_, i) => ({
              length: 52,
              offset: 52 * i,
              index: i,
            })}
            renderItem={({ item: s }) => (
              <Pressable
                style={[
                  styles.pickerRow,
                  state === s && styles.pickerRowActive,
                ]}
                onPress={() => {
                  setState(s);
                  setStatePickerOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerRowText,
                    state === s && styles.pickerRowTextActive,
                  ]}
                >
                  {s.replace(/_/g, " ")}
                </Text>
                {state === s && (
                  <Ionicons name="checkmark" size={18} color={Colors.primary} />
                )}
              </Pressable>
            )}
            ListFooterComponent={<View style={{ height: 40 }} />}
          />
        </View>
      )}

      {/* Location picker */}
      {locationPickerOpen && (
        <View style={styles.pickerSheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Pressable
              onPress={() => setLocationPickerOpen(false)}
              hitSlop={8}
              style={styles.backBtn}
            >
              <Ionicons name="arrow-back" size={20} color={Colors.foreground} />
            </Pressable>
            <Text style={styles.title}>Select Origin</Text>
            <View style={{ width: 28 }} />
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
                  <Ionicons name="checkmark" size={18} color={Colors.primary} />
                )}
              </Pressable>
            )}
            ListFooterComponent={<View style={{ height: 40 }} />}
          />
        </View>
      )}

      {/* Main form */}
      {!statePickerOpen && !locationPickerOpen && (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.sheet}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>
              {mode === "edit" ? "Edit Pickup Location" : "Add Pickup Location"}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={Colors.placeholder} />
            </Pressable>
          </View>

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Name *</Text>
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
              <Ionicons
                name="chevron-forward"
                size={16}
                color={Colors.placeholder}
              />
            </Pressable>

            <Text style={styles.sectionTitle}>Pickup Address</Text>

            <Text style={styles.label}>Address Line 1 *</Text>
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

            <Text style={styles.label}>State *</Text>
            <Pressable
              style={styles.selectBtn}
              onPress={() => setStatePickerOpen(true)}
            >
              <Text
                style={[
                  styles.selectBtnText,
                  !state && styles.selectBtnPlaceholder,
                ]}
              >
                {state ? state.replace(/_/g, " ") : "Select state"}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={Colors.placeholder}
              />
            </Pressable>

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
              <Switch
                value={isActive}
                onValueChange={setIsActive}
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
              onPress={handleSave}
              loading={isSubmitting}
              style={styles.submitBtn}
            >
              {mode === "edit" ? "Save Changes" : "Create Pickup Location"}
            </Button>

            <View style={{ height: 40 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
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
  pickerSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "70%",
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
  backBtn: { padding: 4 },
  title: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  body: { padding: 16 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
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
