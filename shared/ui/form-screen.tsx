import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { BottomActionBar } from "@/shared/ui/bottom-action-bar";

/**
 * A New or Edit page (redesign, 2026-11-06: creating or editing a record
 * is a page, not a sheet): the header, the fields scrolling, any error,
 * and Save in the bottom bar. `loading` shows a spinner in place of the
 * fields while the record loads; `missing` a line when it's gone.
 */
export function FormScreen({
  title,
  right,
  submitLabel,
  onSubmit,
  submitting,
  error,
  loading,
  missing,
  children,
}: {
  title: string;
  right?: React.ReactNode;
  submitLabel: string;
  onSubmit: () => void;
  submitting?: boolean;
  error?: string | null;
  loading?: boolean;
  missing?: string;
  children?: React.ReactNode;
}) {
  const contentWidth = useContentWidth();
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <WashHeader title={title} right={right} />
        {loading ? (
          <ActivityIndicator color={Colors.primary} style={styles.loading} />
        ) : missing ? (
          <Text style={styles.missing}>{missing}</Text>
        ) : (
          <>
            <KeyboardAwareScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
              {error ? <Text style={styles.error}>{error}</Text> : null}
            </KeyboardAwareScrollView>
            <BottomActionBar
              primary={{ label: submitLabel, onPress: onSubmit, loading: submitting }}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

/** A labelled text field for a FormScreen. */
export function TextField({
  label,
  hint,
  multiline,
  style,
  ...props
}: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.multiline, style]}
        placeholderTextColor={Colors.placeholder}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        accessibilityLabel={label}
        {...props}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 20 },
  loading: { marginTop: 40 },
  missing: {
    marginTop: 16,
    paddingHorizontal: 16,
    fontSize: 15,
    color: Colors.foregroundMuted,
  },
  error: { fontSize: 14, color: Colors.error },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: "500", color: Colors.foregroundMuted },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: Colors.foreground,
  },
  multiline: { height: 96, paddingTop: 12 },
  hint: { fontSize: 13, lineHeight: 18, color: Colors.foregroundMuted },
});
