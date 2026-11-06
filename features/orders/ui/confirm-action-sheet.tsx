import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  requireText?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
};

export function ConfirmActionSheet({
  open,
  title,
  description,
  confirmLabel,
  destructive,
  requireText,
  onConfirm,
  onClose,
}: Props) {
  const [typed, setTyped] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canConfirm = requireText ? typed.trim() === requireText : true;

  const handleConfirm = async () => {
    setLoading(true);
    setError(null);
    try {
      await onConfirm();
      setTyped("");
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Something went wrong — please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      keyboardAvoiding
      showHandle={true}
    >
      <View style={styles.content}>
        <View style={styles.iconBox}>
          <Feather
            name={destructive ? "alert-triangle" : "help-circle"}
            size={32}
            color={destructive ? Colors.error : Colors.primary}
          />
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>

        {!!requireText && (
          <View style={styles.requireBox}>
            <Text style={styles.requireLabel}>
              Type <Text style={styles.requireCode}>{requireText}</Text> to
              confirm
            </Text>
            <TextInput
              style={styles.requireInput}
              value={typed}
              onChangeText={setTyped}
              placeholder={requireText}
              placeholderTextColor="#c0c0d8"
              autoCapitalize="none"
            />
          </View>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.buttons}>
          <Pressable
            style={styles.cancelBtn}
            onPress={onClose}
            disabled={loading}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>

          <Pressable
            style={[
              styles.confirmBtn,
              destructive && styles.destructiveConfirmBtn,
              (!canConfirm || loading) && styles.disabledBtn,
            ]}
            onPress={handleConfirm}
            disabled={!canConfirm || loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.confirmBtnText}>{confirmLabel}</Text>
            )}
          </Pressable>
        </View>
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
    gap: 12,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 8,
  },
  // The old bespoke sheet had gap on its container; the SheetModal
  // migration lost it — this wrapper restores the vertical rhythm.
  content: { gap: 12 },
  iconBox: { alignItems: "center" },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
  },
  description: {
    fontSize: 14,
    color: Colors.placeholder,
    textAlign: "center",
    lineHeight: 20,
  },
  requireBox: { gap: 8 },
  requireLabel: { fontSize: 14, color: Colors.foreground },
  requireCode: { fontWeight: "600", color: Colors.foreground },
  requireInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: Colors.error },
  buttons: { flexDirection: "row", gap: 10, marginTop: 8, marginBottom: 30 },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  confirmBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  destructiveConfirmBtn: { backgroundColor: Colors.error },
  disabledBtn: { opacity: 0.5 },
  confirmBtnText: { fontSize: 15, fontWeight: "600", color: "#fff" },
});
