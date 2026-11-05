import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useCompanyUsers } from "@/features/settings/team/hooks/use-team";
import { useStoreEmailRecipients } from "../hooks/use-store-email-recipients";

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

const nameOf = (r: { firstName?: string | null; lastName?: string | null }) =>
  [r.firstName, r.lastName].filter(Boolean).join(" ");

/**
 * Store emails, as admin's section on Store settings (#105): the store
 * email always gets them, and this is everyone else who should. Changes
 * save straight away, apart from the store form's Save. People without
 * stores.update see the list but can't change it.
 */
export function StoreEmailRecipients({
  storeId,
  storeEmail,
  canEdit,
}: {
  storeId: string;
  storeEmail: string;
  canEdit: boolean;
}) {
  const { recipients, isLoading, add, remove } =
    useStoreEmailRecipients(storeId);
  const { data: team = [] } = useCompanyUsers();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const listedUserIds = new Set(recipients.map((r) => r.userId));
  const listedEmails = new Set(recipients.map((r) => r.email.toLowerCase()));
  const addableMembers = team.filter(
    (m) =>
      m.isActive !== false &&
      !listedUserIds.has(m.id) &&
      !listedEmails.has(m.email.toLowerCase()) &&
      m.email.toLowerCase() !== storeEmail.trim().toLowerCase(),
  );

  const failed = (e: unknown) =>
    setError(getApiErrorMessage(e) ?? "That didn't save. Try again.");

  const addEmail = () => {
    const value = email.trim();
    if (!EMAIL_PATTERN.test(value)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    add.mutate(
      { email: value },
      { onSuccess: () => setEmail(""), onError: failed },
    );
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Store emails</Text>
      <Text style={styles.hint}>
        Paid orders, payment proofs, quote and booking requests, and contact
        form messages go to{" "}
        <Text style={styles.strong}>{storeEmail || "the store email"}</Text>
        {canEdit ? ". Add anyone else who should get them." : "."}
      </Text>

      {isLoading ? (
        <ActivityIndicator color={Colors.primary} />
      ) : (
        recipients.map((r) => {
          const name = nameOf(r);
          return (
            <View key={r.id} style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.name} numberOfLines={1}>
                  {name || r.email}
                </Text>
                {!!name && (
                  <Text style={styles.email} numberOfLines={1}>
                    {r.email}
                  </Text>
                )}
              </View>
              {canEdit && (
                <Pressable
                  onPress={() =>
                    remove.mutate(r.id, { onError: failed })
                  }
                  disabled={remove.isPending}
                  hitSlop={8}
                  accessibilityLabel={`Remove ${name || r.email}`}
                >
                  <Feather name="x" size={18} color={Colors.placeholder} />
                </Pressable>
              )}
            </View>
          );
        })
      )}

      {canEdit && (
        <>
          {addableMembers.length > 0 && (
            <Pressable
              style={({ pressed }) => [
                styles.select,
                pressed && { opacity: 0.7 },
              ]}
              onPress={() => setPickerOpen(true)}
            >
              <Text style={styles.selectText}>Add a team member</Text>
              <Feather name="chevron-down" size={16} color={Colors.placeholder} />
            </Pressable>
          )}
          <View style={styles.addRow}>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                setError(null);
              }}
              placeholder="Or add another email address"
              placeholderTextColor={Colors.placeholder}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={addEmail}
            />
            <Pressable
              style={({ pressed }) => [
                styles.addBtn,
                (pressed || add.isPending) && { opacity: 0.7 },
              ]}
              onPress={addEmail}
              disabled={add.isPending}
            >
              <Text style={styles.addBtnText}>Add</Text>
            </Pressable>
          </View>
        </>
      )}
      {error && <Text style={styles.error}>{error}</Text>}

      {pickerOpen && (
        <SheetModal visible onClose={() => setPickerOpen(false)} showHandle>
          <Text style={styles.sheetTitle}>Add a team member</Text>
          {addableMembers.map((m) => (
            <Pressable
              key={m.id}
              style={styles.option}
              onPress={() => {
                setPickerOpen(false);
                setError(null);
                add.mutate({ userId: m.id }, { onError: failed });
              }}
            >
              <Text style={styles.name}>{nameOf(m) || m.email}</Text>
              {!!nameOf(m) && <Text style={styles.email}>{m.email}</Text>}
            </Pressable>
          ))}
        </SheetModal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 12,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  hint: { fontSize: 13, color: Colors.foregroundMuted, lineHeight: 18 },
  strong: { fontWeight: "600", color: Colors.foreground },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  rowText: { flex: 1, minWidth: 0 },
  name: { fontSize: 14, color: Colors.foreground },
  email: { fontSize: 12, color: Colors.foregroundMuted },
  select: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  selectText: { fontSize: 15, color: Colors.placeholder },
  addRow: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    minWidth: 0,
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: Colors.foreground,
    backgroundColor: Colors.card,
  },
  addBtn: {
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  error: { fontSize: 13, color: Colors.error },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 8,
  },
  option: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
});
