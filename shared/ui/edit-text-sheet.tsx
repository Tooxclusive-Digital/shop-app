import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  type KeyboardTypeOptions,
} from "react-native";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Button } from "@/shared/ui/button";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

/**
 * One field, edited from a tap-to-edit row (redesign, 2026-11-06): the
 * row opens this, Save writes it and closes. Mount it only while open
 * (`{open && <EditTextSheet … />}`) so it starts from the saved value.
 */
export function EditTextSheet({
  title,
  initialValue,
  placeholder,
  hint,
  keyboardType,
  autoCapitalize,
  validate,
  multiline = false,
  onSave,
  onClose,
}: {
  title: string;
  initialValue: string;
  placeholder?: string;
  hint?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  /** An error message, or null when the value will do. */
  validate?: (value: string) => string | null;
  /** A few lines of prose (a quote line's description): a taller box
   * where Return starts a new line. */
  multiline?: boolean;
  onSave: (value: string) => Promise<unknown>;
  onClose: () => void;
}) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const trimmed = value.trim();
    const problem = validate?.(trimmed) ?? null;
    if (problem) return setError(problem);
    if (trimmed === initialValue.trim()) return onClose();
    setSaving(true);
    try {
      await onSave(trimmed);
      onClose();
    } catch (e) {
      setError(getApiErrorMessage(e) ?? "That didn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SheetModal visible onClose={onClose} keyboardAvoiding>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.body}>
        <TextInput
          style={[styles.input, multiline && styles.inputMultiline]}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : undefined}
          value={value}
          onChangeText={(t) => {
            setValue(t);
            setError(null);
          }}
          placeholder={placeholder}
          placeholderTextColor={Colors.placeholder}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={multiline}
          autoFocus
          returnKeyType={multiline ? "default" : "done"}
          onSubmitEditing={multiline ? undefined : save}
          accessibilityLabel={title}
        />
        {error ? (
          <Text style={styles.error}>{error}</Text>
        ) : hint ? (
          <Text style={styles.hint}>{hint}</Text>
        ) : null}
        <Button onPress={save} loading={saving}>
          Save
        </Button>
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { marginTop: 14, gap: 10 },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 16,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
  inputMultiline: { height: 120, paddingTop: 10, paddingBottom: 10 },
  hint: { fontSize: 13, color: Colors.foregroundMuted },
  error: { fontSize: 13, color: Colors.error },
});
