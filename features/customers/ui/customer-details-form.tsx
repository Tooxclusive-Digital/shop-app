import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { Toggle } from "@/shared/ui/toggle";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useUpdateCustomer } from "../hooks/use-customers";
import type { CustomerDetail } from "../types/admin-customer.type";

/**
 * The customer's own details, editable in place.
 *
 * These five fields used to live behind an "Edit Details" item in the
 * header's overflow menu, which opened a sheet — the only item that menu
 * had. With the address already editable inline, a modal for the name and
 * phone directly above it was the odd one out.
 *
 * Keyed by the caller on the customer id, so state seeds from the record
 * rather than being synced into it by an effect.
 */
export function CustomerDetailsForm({
  customer,
  onSaved,
}: {
  customer: CustomerDetail;
  onSaved?: () => void;
}) {
  const updateCustomer = useUpdateCustomer(customer.id);

  const [firstName, setFirstName] = useState(customer.firstName ?? "");
  const [lastName, setLastName] = useState(customer.lastName ?? "");
  const [phone, setPhone] = useState(customer.phone ?? "");
  const [marketingOptIn, setMarketingOptIn] = useState(
    !!customer.marketingOptIn,
  );
  const [isActive, setIsActive] = useState(customer.isActive !== false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    try {
      await updateCustomer.mutateAsync({
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        phone: phone.trim() || undefined,
        marketingOptIn,
        isActive,
      });
      onSaved?.();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ??
          "Could not update customer — please try again.",
      );
    }
  };

  return (
    <View>
      <Text style={styles.label}>First name</Text>
      <TextInput
        style={styles.input}
        value={firstName}
        onChangeText={setFirstName}
        placeholder="Jane"
        placeholderTextColor={Colors.placeholder}
        autoCapitalize="words"
      />

      <Text style={styles.label}>Last name</Text>
      <TextInput
        style={styles.input}
        value={lastName}
        onChangeText={setLastName}
        placeholder="Doe"
        placeholderTextColor={Colors.placeholder}
        autoCapitalize="words"
      />

      <Text style={styles.label}>Phone</Text>
      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        placeholder="+44…"
        placeholderTextColor={Colors.placeholder}
        keyboardType="phone-pad"
      />

      <Pressable
        style={styles.checkRow}
        onPress={() => setMarketingOptIn(!marketingOptIn)}
      >
        <View style={[styles.checkbox, marketingOptIn && styles.checkboxActive]}>
          {marketingOptIn && <Feather name="check" size={12} color="#fff" />}
        </View>
        <Text style={styles.checkLabel}>
          They agree to receive promotional emails
        </Text>
      </Pressable>

      <View style={styles.toggleRow}>
        <View style={styles.toggleText}>
          <Text style={styles.toggleLabel}>Active</Text>
          <Text style={styles.toggleHint}>
            An inactive customer can&apos;t sign in or place orders.
          </Text>
        </View>
        <Toggle value={isActive} onValueChange={setIsActive} />
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <Button
        onPress={handleSave}
        loading={updateCustomer.isPending}
        style={styles.submitBtn}
        fullWidth={false}
      >
        Save changes
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: "500",
    color: Colors.foregroundMuted,
    marginTop: 14,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    fontSize: 15,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkLabel: { flex: 1, fontSize: 13, color: Colors.foreground },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 18,
  },
  toggleText: { flex: 1, gap: 2 },
  toggleLabel: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  toggleHint: { fontSize: 12, color: Colors.foregroundMuted },
  errorBox: {
    marginTop: 16,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: { marginTop: 20 },
});
