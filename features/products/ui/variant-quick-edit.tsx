import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from "react-native";

import { Colors } from "@/shared/constants/colors";

/**
 * One field of a variant, saved on its own.
 *
 * The admin edits these in a table row; a phone has no room for five
 * columns, so the row expands instead. What both share is the point:
 * changing one number on eight variants should not mean opening eight
 * forms.
 *
 * Saves on blur, and does nothing when the value has not changed — so
 * tabbing through the fields never fires a request per field.
 */
export function QuickField({
  label,
  value,
  prefix,
  suffix,
  onSave,
  keyboardType = "decimal-pad",
}: {
  label: string;
  value: string | number | null | undefined;
  prefix?: string;
  /** A unit after the number, e.g. "kg". */
  suffix?: string;
  onSave: (next: string | null) => Promise<unknown>;
  keyboardType?: "decimal-pad" | "number-pad";
}) {
  const initial = value == null ? "" : String(value);
  // Only meaningful while focused. Outside of that the field renders from
  // `initial`, so a save elsewhere — the edit sheet, a refetch — shows
  // without an effect syncing it back, and nothing can overwrite what the
  // merchant is typing.
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const shown = draft ?? initial;

  const commit = async () => {
    const trimmed = shown.trim();
    setDraft(null);

    if (trimmed === initial.trim()) return;

    setSaving(true);
    setFailed(false);
    try {
      await onSave(trimmed === "" ? null : trimmed);
    } catch {
      // Falling back to `initial` puts the stored value on screen rather
      // than leaving a number that is not what the server holds.
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, failed && styles.inputWrapError]}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          value={shown}
          onChangeText={setDraft}
          onBlur={commit}
          keyboardType={keyboardType}
          selectTextOnFocus
          editable={!saving}
          style={styles.input}
          placeholder="—"
          placeholderTextColor={Colors.placeholder}
        />
        {saving ? (
          <ActivityIndicator size="small" color={Colors.placeholder} />
        ) : suffix ? (
          <Text style={styles.prefix}>{suffix}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flex: 1, minWidth: 0 },
  label: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    marginBottom: 4,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 40,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    backgroundColor: Colors.card,
  },
  inputWrapError: { borderColor: Colors.error },
  prefix: { fontSize: 13, color: Colors.placeholder },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    color: Colors.foreground,
    padding: 0,
  },
});
