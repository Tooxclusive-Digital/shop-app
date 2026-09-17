import { View, Text, StyleSheet, TextInput, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import {
  useCreateCustomerAddress,
  useUpdateCustomerAddress,
} from "../hooks/use-customers";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { CustomerAddress } from "../types/admin-customer.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";

type Props = {
  customerId: string;
  /** Pass to edit; omit to create. */
  address?: CustomerAddress | null;
  /** Called after a successful save. */
  onSaved?: () => void;
  /** Hidden in the simple case, where the form IS the section and there
   * is nothing to cancel back to. */
  onCancel?: () => void;
};

/**
 * The address fields, inline rather than in a modal.
 *
 * Mirrors admin: with one address or none the form is the section itself,
 * prefilled or blank. Only a customer with several needs a list to pick
 * from first. A sheet for twelve fields meant a modal covering the screen
 * to edit the one address most customers have.
 *
 * Keyed by the caller on the address id, so switching which address is
 * being edited remounts the form and re-seeds it from that record —
 * no effect syncing twelve fields into state.
 */
export function AddressForm({
  customerId,
  address,
  onSaved,
  onCancel,
}: Props) {
  const isEdit = !!address;
  const createAddress = useCreateCustomerAddress(customerId);
  const updateAddress = useUpdateCustomerAddress(customerId, address?.id);

  const [label, setLabel] = useState(address?.label ?? "");
  const [addressee, setAddressee] = useState(
    (address as any)?.addressee ?? "",
  );
  const [companyName, setCompanyName] = useState(
    (address as any)?.companyName ?? "",
  );
  const [firstName, setFirstName] = useState(address?.firstName ?? "");
  const [lastName, setLastName] = useState(address?.lastName ?? "");
  const [line1, setLine1] = useState(address?.line1 ?? "");
  const [line2, setLine2] = useState(address?.line2 ?? "");
  const [city, setCity] = useState(address?.city ?? "");
  const [state, setState] = useState(address?.state ?? "");
  const [postalCode, setPostalCode] = useState(address?.postalCode ?? "");
  const [country, setCountry] = useState(address?.country ?? "Nigeria");
  const [phone, setPhone] = useState(address?.phone ?? "");
  const [isDefaultShipping, setIsDefaultShipping] = useState(
    !!address?.isDefaultShipping,
  );
  const [isDefaultBilling, setIsDefaultBilling] = useState(
    !!address?.isDefaultBilling,
  );
  const [error, setError] = useState<string | null>(null);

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
      onSaved?.();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not save address — please try again.");
    }
  };

  const isPending = createAddress.isPending || updateAddress.isPending;

  return (
    <View style={styles.form}>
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

            <Text style={styles.label}>Address Line 1<RequiredMark /></Text>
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
            <TextInput
              style={styles.input}
              value={state}
              onChangeText={setState}
              placeholder="Lagos"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />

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
                  <Feather name="check" size={12} color="#fff" />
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
                  <Feather name="check" size={12} color="#fff" />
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

            <View style={styles.actions}>
              <Button onPress={handleSave} loading={isPending} fullWidth={false}>
                {isEdit ? "Save changes" : "Add address"}
              </Button>
              {/* Nothing to cancel back to when the form is the whole
                  section — closing it would leave an empty heading. */}
              {!!onCancel && (
                <Button
                  variant="ghost"
                  onPress={onCancel}
                  fullWidth={false}
                  disabled={isPending}
                >
                  Cancel
                </Button>
              )}
            </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 0 },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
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
  label: {
    fontSize: 12,
    fontWeight: "600",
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
});
