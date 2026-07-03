import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  useCreateCustomerAddress,
  useUpdateCustomerAddress,
} from "../hooks/use-customers";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { CustomerAddress } from "../types/admin-customer.type";

type Props = {
  open: boolean;
  onClose: () => void;
  customerId: string;
  address?: CustomerAddress | null;
};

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

export function AddressSheet({ open, onClose, customerId, address }: Props) {
  const isEdit = !!address;
  const createAddress = useCreateCustomerAddress(customerId);
  const updateAddress = useUpdateCustomerAddress(customerId, address?.id);

  const [label, setLabel] = useState("");
  const [addressee, setAddressee] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("Nigeria");
  const [phone, setPhone] = useState("");
  const [isDefaultShipping, setIsDefaultShipping] = useState(false);
  const [isDefaultBilling, setIsDefaultBilling] = useState(false);
  const [stateOpen, setStateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setLabel(address?.label ?? "");
      setAddressee((address as any)?.addressee ?? "");
      setCompanyName((address as any)?.companyName ?? "");
      setFirstName(address?.firstName ?? "");
      setLastName(address?.lastName ?? "");
      setLine1(address?.line1 ?? "");
      setLine2(address?.line2 ?? "");
      setCity(address?.city ?? "");
      setState(address?.state ?? "");
      setPostalCode(address?.postalCode ?? "");
      setCountry(address?.country ?? "Nigeria");
      setPhone(address?.phone ?? "");
      setIsDefaultShipping(!!address?.isDefaultShipping);
      setIsDefaultBilling(!!address?.isDefaultBilling);
      setStateOpen(false);
      setError(null);
    }
  }, [open, address]);

  const handleSave = async () => {
    if (!line1.trim()) {
      setError("Address line 1 is required");
      return;
    }
    setError(null);

    const payload = {
      label: label.trim() || undefined,
      addressee: addressee.trim() || undefined,
      companyName: companyName.trim() || undefined,
      firstName: firstName.trim() || undefined,
      lastName: lastName.trim() || undefined,
      line1: line1.trim(),
      line2: line2.trim() || undefined,
      city: city.trim() || undefined,
      state: state || undefined,
      postalCode: postalCode.trim() || undefined,
      country: country.trim() || undefined,
      phone: phone.trim() || undefined,
      isDefaultShipping,
      isDefaultBilling,
    };

    try {
      if (isEdit) {
        await updateAddress.mutateAsync(payload);
      } else {
        await createAddress.mutateAsync(payload);
      }
      onClose();
    } catch (e: any) {
      setError(e.message ?? "Failed to save address");
    }
  };

  const isPending = createAddress.isPending || updateAddress.isPending;

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (stateOpen) setStateOpen(false);
        else onClose();
      }}
    >
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (stateOpen) setStateOpen(false);
          else onClose();
        }}
      />

      {stateOpen ? (
        <View style={styles.pickerSheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Pressable
              onPress={() => setStateOpen(false)}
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
            keyExtractor={(item) => item}
            initialNumToRender={15}
            maxToRenderPerBatch={15}
            windowSize={5}
            getItemLayout={(_, index) => ({
              length: 52,
              offset: 52 * index,
              index,
            })}
            renderItem={({ item: s }) => (
              <Pressable
                style={[styles.stateRow, state === s && styles.stateRowActive]}
                onPress={() => {
                  setState(s);
                  setStateOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.stateText,
                    state === s && styles.stateTextActive,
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
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.sheet}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>
              {isEdit ? "Edit Address" : "Add Address"}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={Colors.placeholder} />
            </Pressable>
          </View>

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Label</Text>
            <TextInput
              style={styles.input}
              value={label}
              onChangeText={setLabel}
              placeholder="e.g. Home, Office"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />

            {/* Invoice addressee */}
            <Text style={styles.label}>Addressee</Text>
            <TextInput
              style={styles.input}
              value={addressee}
              onChangeText={setAddressee}
              placeholder="e.g. Procurement Manager"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />
            <Text style={styles.hint}>
              Used as the name on invoices. Overrides first/last name if set.
            </Text>

            <Text style={styles.label}>Company Name</Text>
            <TextInput
              style={styles.input}
              value={companyName}
              onChangeText={setCompanyName}
              placeholder="e.g. Acme Corporation"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />

            <View style={styles.row}>
              <View style={styles.half}>
                <Text style={styles.label}>First Name</Text>
                <TextInput
                  style={styles.input}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Jane"
                  placeholderTextColor={Colors.placeholder}
                  autoCapitalize="words"
                />
              </View>
              <View style={styles.half}>
                <Text style={styles.label}>Last Name</Text>
                <TextInput
                  style={styles.input}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Doe"
                  placeholderTextColor={Colors.placeholder}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <Text style={styles.label}>Address Line 1 *</Text>
            <TextInput
              style={[styles.input, !line1 && styles.inputRequired]}
              value={line1}
              onChangeText={setLine1}
              placeholder="123 Street"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />

            <Text style={styles.label}>Address Line 2</Text>
            <TextInput
              style={styles.input}
              value={line2}
              onChangeText={setLine2}
              placeholder="Apt, suite, etc."
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />

            <View style={styles.row}>
              <View style={styles.half}>
                <Text style={styles.label}>City</Text>
                <TextInput
                  style={styles.input}
                  value={city}
                  onChangeText={setCity}
                  placeholder="Lagos"
                  placeholderTextColor={Colors.placeholder}
                  autoCapitalize="words"
                />
              </View>
              <View style={styles.half}>
                <Text style={styles.label}>Postal Code</Text>
                <TextInput
                  style={styles.input}
                  value={postalCode}
                  onChangeText={setPostalCode}
                  placeholder="100001"
                  placeholderTextColor={Colors.placeholder}
                  keyboardType="number-pad"
                />
              </View>
            </View>

            <Text style={styles.label}>State</Text>
            <Pressable
              style={styles.selectBtn}
              onPress={() => setStateOpen(true)}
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

            <Text style={styles.label}>Country</Text>
            <TextInput
              style={styles.input}
              value={country}
              onChangeText={setCountry}
              placeholder="Nigeria"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />

            <Text style={styles.label}>Phone</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="+234..."
              placeholderTextColor={Colors.placeholder}
              keyboardType="phone-pad"
            />

            <Pressable
              style={styles.checkRow}
              onPress={() => setIsDefaultShipping(!isDefaultShipping)}
            >
              <View
                style={[
                  styles.checkbox,
                  isDefaultShipping && styles.checkboxActive,
                ]}
              >
                {isDefaultShipping && (
                  <Ionicons name="checkmark" size={12} color="#fff" />
                )}
              </View>
              <View>
                <Text style={styles.checkLabel}>Default shipping address</Text>
                <Text style={styles.checkDesc}>
                  Use this address for deliveries
                </Text>
              </View>
            </Pressable>

            <Pressable
              style={styles.checkRow}
              onPress={() => setIsDefaultBilling(!isDefaultBilling)}
            >
              <View
                style={[
                  styles.checkbox,
                  isDefaultBilling && styles.checkboxActive,
                ]}
              >
                {isDefaultBilling && (
                  <Ionicons name="checkmark" size={12} color="#fff" />
                )}
              </View>
              <View>
                <Text style={styles.checkLabel}>Default billing address</Text>
                <Text style={styles.checkDesc}>
                  Use this address for invoices
                </Text>
              </View>
            </Pressable>

            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <Button
              onPress={handleSave}
              loading={isPending}
              style={styles.submitBtn}
            >
              {isEdit ? "Save Changes" : "Add Address"}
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
    maxHeight: "80%",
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
    marginTop: 14,
  },
  hint: {
    fontSize: 11,
    color: Colors.subtle,
    marginTop: 4,
    marginBottom: 2,
  },
  row: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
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
  inputRequired: { borderColor: Colors.error },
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
  checkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginTop: 12,
    padding: 14,
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  checkDesc: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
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
  stateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  stateRowActive: { backgroundColor: Colors.primaryLight },
  stateText: { fontSize: 15, color: Colors.foreground },
  stateTextActive: { color: Colors.primary, fontWeight: "600" },
});
