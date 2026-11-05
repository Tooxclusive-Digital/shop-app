import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { Toggle } from "@/shared/ui/toggle";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useUpdateCustomer } from "../hooks/use-customers";
import type { CustomerDetail } from "../types/admin-customer.type";
import { contactName } from "../lib/customer-name";
import { RequiredMark } from "@/shared/ui/required-mark";

/**
 * The customer's own details, editable in place: who invoices and quotes
 * bill, as admin's Customer details (#96). The display name is what
 * prints, the company prints under it when different, and first/last
 * name are the contact person.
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

  const [displayName, setDisplayName] = useState(
    customer.displayName ?? contactName(customer),
  );
  const [companyName, setCompanyName] = useState(customer.companyName ?? "");
  const [firstName, setFirstName] = useState(customer.firstName ?? "");
  const [lastName, setLastName] = useState(customer.lastName ?? "");
  const [billingEmail, setBillingEmail] = useState(
    customer.billingEmail ?? "",
  );
  const [phone, setPhone] = useState(customer.phone ?? "");
  const [taxId, setTaxId] = useState(customer.taxId ?? "");
  const [marketingOptIn, setMarketingOptIn] = useState(
    !!customer.marketingOptIn,
  );
  const [isActive, setIsActive] = useState(customer.isActive !== false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!displayName.trim()) {
      setError("Enter a display name");
      return;
    }
    const email = billingEmail.trim();
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email");
      return;
    }
    setError(null);
    try {
      // A cleared optional field goes as "", which the backend clears;
      // left out, the old value stayed.
      await updateCustomer.mutateAsync({
        displayName: displayName.trim(),
        companyName: companyName.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        billingEmail: email,
        phone: phone.trim(),
        taxId: taxId.trim(),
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
      <Text style={styles.label}>
        Display name<RequiredMark />
      </Text>
      <TextInput
        style={styles.input}
        value={displayName}
        onChangeText={setDisplayName}
        placeholder="e.g. The Wheatbaker Hotel"
        placeholderTextColor={Colors.placeholder}
        autoCapitalize="words"
      />
      <Text style={styles.hint}>Printed on invoices and quotes.</Text>

      <Text style={styles.label}>Company</Text>
      <TextInput
        style={styles.input}
        value={companyName}
        onChangeText={setCompanyName}
        placeholder="Optional"
        placeholderTextColor={Colors.placeholder}
        autoCapitalize="words"
      />

      <Text style={styles.label}>Contact person</Text>
      <View style={styles.pair}>
        <TextInput
          style={[styles.input, styles.half]}
          value={firstName}
          onChangeText={setFirstName}
          placeholder="First name"
          placeholderTextColor={Colors.placeholder}
          autoCapitalize="words"
        />
        <TextInput
          style={[styles.input, styles.half]}
          value={lastName}
          onChangeText={setLastName}
          placeholder="Last name"
          placeholderTextColor={Colors.placeholder}
          autoCapitalize="words"
        />
      </View>

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        value={billingEmail}
        onChangeText={setBillingEmail}
        placeholder="billing@company.com"
        placeholderTextColor={Colors.placeholder}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <Text style={styles.label}>Phone</Text>
      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        placeholder="+234…"
        placeholderTextColor={Colors.placeholder}
        keyboardType="phone-pad"
      />

      <Text style={styles.label}>Tax ID</Text>
      <TextInput
        style={styles.input}
        value={taxId}
        onChangeText={setTaxId}
        placeholder="Optional"
        placeholderTextColor={Colors.placeholder}
        autoCapitalize="characters"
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
  hint: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 6 },
  pair: { flexDirection: "row", gap: 8 },
  half: { flex: 1, minWidth: 0 },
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
