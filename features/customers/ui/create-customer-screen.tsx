import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
} from "react-native";
import { useState } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useCreateCustomer } from "../hooks/use-customers";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

/**
 * Customer and address in one screen, saved in one request.
 *
 * Previously a sheet with no address at all: a merchant created the
 * customer, then opened a second modal from the detail screen to add
 * where they live. The backend has always accepted a nested address on
 * create — the app just never sent one.
 *
 * The address section is optional and always visible, matching admin. A
 * merchant who only has an email is not stopped by fields they cannot
 * answer; one who has the address does not have to come back for it.
 */
export function CreateCustomerScreen() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const createCustomer = useCreateCustomer();

  const [email, setEmail] = useState("");
  // Who invoices and quotes bill (admin #96). Left blank, the display
  // name is the contact's name.
  const [displayName, setDisplayName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("");
  const [addressPhone, setAddressPhone] = useState("");

  const [error, setError] = useState<string | null>(null);

  /** Whether the merchant has started filling the address in at all. An
   * untouched section is omitted entirely rather than sent half-empty. */
  const startedAddress = !!(
    line1.trim() ||
    line2.trim() ||
    city.trim() ||
    state.trim() ||
    postalCode.trim() ||
    country.trim()
  );

  const handleCreate = async () => {
    if (!email.trim()) {
      setError("Email is required");
      return;
    }
    if (!email.includes("@")) {
      setError("Enter a valid email");
      return;
    }

    // line1, city and country are required by the backend once an address
    // is present at all — better to say so here than have the whole
    // customer rejected for a half-filled optional section.
    if (startedAddress) {
      if (!line1.trim()) {
        setError("Address line 1 is required to save an address");
        return;
      }
      if (!city.trim()) {
        setError("City is required to save an address");
        return;
      }
      if (!country.trim()) {
        setError("Country is required to save an address");
        return;
      }
    }

    setError(null);
    try {
      await createCustomer.mutateAsync({
        email: email.trim().toLowerCase(),
        displayName: displayName.trim() || undefined,
        companyName: companyName.trim() || undefined,
        taxId: taxId.trim() || undefined,
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        phone: phone.trim() || undefined,
        marketingOptIn,
        storeId: activeStoreId,
        address: startedAddress
          ? {
              label: "Default",
              line1: line1.trim(),
              line2: line2.trim() || undefined,
              city: city.trim(),
              state: state.trim() || undefined,
              postalCode: postalCode.trim() || undefined,
              country: country.trim(),
              phone: addressPhone.trim() || phone.trim() || undefined,
            }
          : undefined,
      });
      router.back();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ??
          "Could not create customer — please try again.",
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="New Customer" onBack={() => router.back()} />
          <KeyboardAwareScrollView
            style={styles.body}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.bodyContent}
          >
            <Text style={styles.label}>Email<RequiredMark /></Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="customer@example.com"
              placeholderTextColor={Colors.placeholder}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.label}>Display name</Text>
            <TextInput
              style={styles.input}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="e.g. The Wheatbaker Hotel"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />
            <Text style={styles.hint}>
              Printed on invoices and quotes. Left blank, it&apos;s the
              contact&apos;s name.
            </Text>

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
              <View
                style={[
                  styles.checkbox,
                  marketingOptIn && styles.checkboxActive,
                ]}
              >
                {marketingOptIn && (
                  <Feather name="check" size={12} color="#fff" />
                )}
              </View>
              <Text style={styles.checkLabel}>
                They agree to receive promotional emails
              </Text>
            </Pressable>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Address</Text>
              <Text style={styles.sectionHint}>
                Optional — where invoices and deliveries should go.
              </Text>
            </View>

            <Text style={styles.label}>Address line 1</Text>
            <TextInput
              style={styles.input}
              value={line1}
              onChangeText={setLine1}
              placeholder="12 High Street"
              placeholderTextColor={Colors.placeholder}
            />

            <Text style={styles.label}>Address line 2</Text>
            <TextInput
              style={styles.input}
              value={line2}
              onChangeText={setLine2}
              placeholder="Flat 4"
              placeholderTextColor={Colors.placeholder}
            />

            <Text style={styles.label}>City</Text>
            <TextInput
              style={styles.input}
              value={city}
              onChangeText={setCity}
              placeholder="Manchester"
              placeholderTextColor={Colors.placeholder}
            />

            <Text style={styles.label}>State / County</Text>
            <TextInput
              style={styles.input}
              value={state}
              onChangeText={setState}
              placeholder="Greater Manchester"
              placeholderTextColor={Colors.placeholder}
            />

            <Text style={styles.label}>Postal code</Text>
            <TextInput
              style={styles.input}
              value={postalCode}
              onChangeText={setPostalCode}
              placeholder="M1 2AB"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="characters"
            />

            <Text style={styles.label}>Country</Text>
            <TextInput
              style={styles.input}
              value={country}
              onChangeText={setCountry}
              placeholder="United Kingdom"
              placeholderTextColor={Colors.placeholder}
            />

            <Text style={styles.label}>Address phone</Text>
            <TextInput
              style={styles.input}
              value={addressPhone}
              onChangeText={setAddressPhone}
              placeholder="Defaults to the customer's number"
              placeholderTextColor={Colors.placeholder}
              keyboardType="phone-pad"
            />

            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <Button
              onPress={handleCreate}
              loading={createCustomer.isPending}
              style={styles.submitBtn}
            >
              Create customer
            </Button>
          </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  flex: { flex: 1 },
  body: { flex: 1 },
  bodyContent: { paddingHorizontal: 20, paddingBottom: 48 },
  hint: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 6 },
  pair: { flexDirection: "row", gap: 8 },
  half: { flex: 1, minWidth: 0 },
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
  section: {
    marginTop: 28,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    gap: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  sectionHint: { fontSize: 13, color: Colors.foregroundMuted },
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
  errorBox: {
    marginTop: 16,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: { marginTop: 24 },
});
