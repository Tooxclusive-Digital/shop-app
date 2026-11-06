import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Button } from "@/shared/ui/button";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useSendQuoteToCustomer } from "../hooks/use-quotes";

type Props = {
  onClose: () => void;
  quoteId: string;
  /** The quote's email, filled in to start with. */
  defaultEmail: string;
  /** Sent before: the button says "Send again". */
  sentBefore?: boolean;
};

/**
 * Email the quote PDF to the customer, attached and as a link (admin
 * #109). The address starts as the quote's own; changing it here sends to
 * that address this once. Mounted only while open.
 */
export function SendQuoteSheet({
  onClose,
  quoteId,
  defaultEmail,
  sentBefore = false,
}: Props) {
  const send = useSendQuoteToCustomer();
  const [email, setEmail] = useState(defaultEmail);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSend = async () => {
    const to = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(to)) {
      setError("Enter a valid email address");
      return;
    }
    setError(null);
    try {
      await send.mutateAsync({
        quoteId,
        toEmail: to !== defaultEmail ? to : undefined,
        message: message.trim() || undefined,
      });
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not send the quote.");
    }
  };

  return (
    <SheetModal
      visible
      onClose={onClose}
      keyboardAvoiding
      padded={false}
      showHandle
    >
      <View style={styles.header}>
        <Text style={styles.title}>
          {sentBefore ? "Send again" : "Send to customer"}
        </Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <Text style={styles.hint}>
          The customer gets the quote PDF by email, attached and as a link.
        </Text>

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            setError(null);
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="customer@email.com"
          placeholderTextColor={Colors.placeholder}
        />

        <Text style={styles.label}>Message (optional)</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          value={message}
          onChangeText={setMessage}
          multiline
          placeholder="Added above the quote in the email"
          placeholderTextColor={Colors.placeholder}
        />

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button onPress={handleSend} loading={send.isPending}>
          {sentBefore ? "Send again" : "Send quote"}
        </Button>
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f8",
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 20, gap: 12 },
  hint: { fontSize: 13, color: Colors.foregroundMuted },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    textTransform: "uppercase",
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 16,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  textarea: { height: 96, paddingTop: 12, textAlignVertical: "top" },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: Colors.error },
});
