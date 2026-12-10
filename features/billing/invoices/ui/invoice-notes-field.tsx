import { useState } from "react";
import { View, Text, TextInput, StyleSheet, Alert } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useUpdateInvoiceNotes } from "../hooks/use-invoices";

/**
 * The note printed under Notes on the invoice PDF, as admin's
 * InvoiceNotesField (#274). Saves when the box loses focus. Left empty,
 * the PDF prints the store's note from Settings › Invoice template.
 * Keyed by the saved value from the parent, so a save seeds it fresh.
 */
export function InvoiceNotesField({
  invoiceId,
  initialValue,
  canEdit,
}: {
  invoiceId: string;
  initialValue: string | null;
  canEdit: boolean;
}) {
  const [notes, setNotes] = useState(initialValue ?? "");
  const update = useUpdateInvoiceNotes();

  const save = () => {
    const next = notes.trim() || null;
    if (next === (initialValue ?? null)) return;
    update.mutate(
      { invoiceId, notes: next },
      {
        onError: (err) =>
          Alert.alert(
            "Notes not saved",
            getApiErrorMessage(err) ?? "Please try again.",
          ),
      },
    );
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={styles.title}>Notes</Text>
        <Text style={styles.hint}>Printed on the invoice PDF</Text>
      </View>
      {canEdit ? (
        <>
          <TextInput
            style={styles.input}
            value={notes}
            onChangeText={setNotes}
            onBlur={save}
            editable={!update.isPending}
            maxLength={2000}
            multiline
            textAlignVertical="top"
            placeholder="e.g. Delivery within 5 working days of payment"
            placeholderTextColor={Colors.placeholder}
          />
          <Text style={styles.hint}>
            Leave empty to print your store&apos;s note from Settings ›
            Invoice template.
          </Text>
        </>
      ) : (
        <Text style={styles.value}>{initialValue || "—"}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  head: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 12,
  },
  title: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  hint: { fontSize: 12, color: Colors.foregroundMuted },
  input: {
    minHeight: 96,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
  value: { fontSize: 14, lineHeight: 20, color: Colors.foreground },
});
