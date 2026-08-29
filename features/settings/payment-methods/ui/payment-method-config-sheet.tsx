import { useEffect, useState } from "react";
import { View, Text, Modal, Pressable, ScrollView, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Colors } from "@/shared/constants/colors";
import type { PaymentMethodConfigDef } from "../config/payment-methods.config";
import type { StorePaymentMethodRow } from "../types/payment-method.type";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  open: boolean;
  onClose: () => void;
  methodDef: PaymentMethodConfigDef | null;
  row: StorePaymentMethodRow | null;
  onSubmit: (config: Record<string, any>) => Promise<void>;
  isSubmitting?: boolean;
};

export function PaymentMethodConfigSheet({
  open,
  onClose,
  methodDef,
  row,
  onSubmit,
  isSubmitting,
}: Props) {
  // Current values shown in the inputs (secret fields always start blank).
  const [values, setValues] = useState<Record<string, string>>({});
  // Tracks which fields the user has actually typed into this session —
  // only these secret fields get included in the submitted payload, so an
  // untouched secret never overwrites a real stored value with "".
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !methodDef) return;

    const initial: Record<string, string> = {};
    for (const field of methodDef.fields) {
      if (field.type === "secret") {
        // SECURITY: secret fields must never be pre-filled from the fetched
        // config, even though the GET response may contain the raw value.
        initial[field.name] = "";
      } else {
        initial[field.name] = row?.config?.[field.name] ?? "";
      }
    }
    setValues(initial);
    setTouched({});
    setError(null);
  }, [open, methodDef, row]);

  if (!methodDef) return null;

  const handleChange = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleSave = async () => {
    // Validate required fields.
    for (const field of methodDef.fields) {
      if (!field.required) continue;
      const isSecret = field.type === "secret";
      if (isSecret) {
        // Secret required fields: only enforce if untouched AND we have no
        // existing connected config already (i.e. first-time setup).
        const hasExisting = row?.status === "connected";
        if (!touched[field.name] && !hasExisting) {
          setError(`${field.label} is required`);
          return;
        }
      } else if (!values[field.name]?.trim()) {
        setError(`${field.label} is required`);
        return;
      }
    }

    setError(null);

    const payload: Record<string, any> = {};
    for (const field of methodDef.fields) {
      if (field.type === "secret") {
        // Only send secret fields the user actually typed into this session.
        if (touched[field.name] && values[field.name]) {
          payload[field.name] = values[field.name];
        }
      } else {
        const v = values[field.name]?.trim();
        if (v) payload[field.name] = v;
      }
    }

    try {
      await onSubmit(payload);
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not save — please try again.");
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      padded={false}
      showHandle={true}
      sheetStyle={{ maxHeight: "90%" }}
      keyboardAvoiding
    >
<View style={styles.header}>
          <Text style={styles.title}>{methodDef.label} Settings</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.body}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
        >
          {methodDef.fields.map((field) => (
            <View key={field.name} style={styles.fieldWrap}>
              <Input
                label={field.label}
                required={field.required}
                value={values[field.name] ?? ""}
                onChangeText={(v) => handleChange(field.name, v)}
                placeholder={
                  field.type === "secret" && row?.status === "connected"
                    ? "•••••••• (unchanged — leave blank to keep current value)"
                    : field.placeholder
                }
                isPassword={field.type === "secret"}
                autoCapitalize="none"
                autoCorrect={false}
                multiline={field.multiline}
                style={field.multiline ? styles.multiline : undefined}
              />
            </View>
          ))}

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button onPress={handleSave} loading={isSubmitting} style={styles.submitBtn}>
            Save Changes
          </Button>
          <View style={{ height: 40 }} />
        </ScrollView>
      </SheetModal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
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
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 16 },
  fieldWrap: { marginBottom: 16 },
  multiline: { height: 90, paddingTop: 12, textAlignVertical: "top" },
  errorBox: {
    marginTop: 4,
    marginBottom: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: { marginTop: 8 },
});
