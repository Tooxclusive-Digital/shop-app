import { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { DateField } from "@/shared/ui/date-field";
import { Button } from "@/shared/ui/button";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useUpdateQuote } from "../hooks/use-quotes";

/**
 * When the quote stops being valid, as admin's Expires row (#239): printed
 * as "Valid until" on the PDF and in the quote email. Clear removes it.
 */
export function EditQuoteExpirySheet({
  quoteId,
  expiresAt,
  onClose,
}: {
  quoteId: string;
  expiresAt: string | null;
  onClose: () => void;
}) {
  const [value, setValue] = useState(expiresAt ? expiresAt.slice(0, 10) : "");
  const [error, setError] = useState<string | null>(null);
  const update = useUpdateQuote();

  const save = async (next: string | null) => {
    setError(null);
    try {
      await update.mutateAsync({ id: quoteId, expiresAt: next });
      onClose();
    } catch (e) {
      setError(getApiErrorMessage(e) ?? "That didn't save. Try again.");
    }
  };

  return (
    <SheetModal visible onClose={onClose}>
      <Text style={styles.title}>Expires</Text>
      <View style={styles.body}>
        <DateField
          value={value}
          onChange={setValue}
          minimumDate={new Date()}
          placeholder="Pick a date"
        />
        <Text style={styles.hint}>
          Printed as &quot;Valid until&quot; on the quote PDF and in its email.
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          onPress={() => save(value || null)}
          loading={update.isPending}
          disabled={!value}
        >
          Save
        </Button>
        {expiresAt ? (
          <Button variant="outline" onPress={() => save(null)}>
            Clear the date
          </Button>
        ) : null}
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { gap: 12, marginTop: 12 },
  hint: { fontSize: 13, color: Colors.foregroundMuted },
  error: { fontSize: 13, color: Colors.error },
});
