import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useCreateCustomer } from "../hooks/use-customers";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function CreateCustomerSheet({ open, onClose }: Props) {
  const { activeStoreId } = useStoreScope();
  const createCustomer = useCreateCustomer();

  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setEmail("");
      setFirstName("");
      setLastName("");
      setPhone("");
      setMarketingOptIn(false);
      setError(null);
    }
  }, [open]);

  const handleCreate = async () => {
    if (!email.trim()) {
      setError("Email is required");
      return;
    }
    if (!email.includes("@")) {
      setError("Enter a valid email");
      return;
    }
    setError(null);
    try {
      await createCustomer.mutateAsync({
        email: email.trim().toLowerCase(),
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        phone: phone.trim() || undefined,
        marketingOptIn,
        storeId: activeStoreId,
      });
      onClose();
    } catch (e: any) {
      setError(e.message ?? "Failed to create customer");
    }
  };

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
          <Text style={styles.title}>Add Customer</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Email *</Text>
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

          <Text style={styles.label}>First Name</Text>
          <TextInput
            style={styles.input}
            value={firstName}
            onChangeText={setFirstName}
            placeholder="Jane"
            placeholderTextColor={Colors.placeholder}
            autoCapitalize="words"
          />

          <Text style={styles.label}>Last Name</Text>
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
            placeholder="+44..."
            placeholderTextColor={Colors.placeholder}
            keyboardType="phone-pad"
          />

          {/* Marketing opt-in toggle */}
          <Pressable
            style={styles.checkRow}
            onPress={() => setMarketingOptIn(!marketingOptIn)}
          >
            <View
              style={[styles.checkbox, marketingOptIn && styles.checkboxActive]}
            >
              {marketingOptIn && (
                <Ionicons name="checkmark" size={12} color="#fff" />
              )}
            </View>
            <Text style={styles.checkLabel}>Marketing opt-in</Text>
          </Pressable>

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
            Create Customer
          </Button>

          <View style={{ height: 20 }} />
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
    maxHeight: "85%",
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
  title: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  body: { padding: 16 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 8,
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
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 16,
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
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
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
