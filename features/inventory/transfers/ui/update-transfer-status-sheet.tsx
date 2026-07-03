import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useEffect, useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useUpdateTransferStatus } from "../hooks/use-transfers";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { TransferListItem, TransferStatus } from "../types/transfer.type";

const STATUS_OPTIONS: { value: TransferStatus; label: string; desc: string }[] =
  [
    { value: "pending", label: "Pending", desc: "No stock movement yet" },
    { value: "in_transit", label: "In Transit", desc: "Stock is being moved" },
    {
      value: "completed",
      label: "Completed",
      desc: "Stock will be moved to destination",
    },
    {
      value: "cancelled",
      label: "Cancelled",
      desc: "Transfer cancelled, no stock movement",
    },
  ];

type Props = {
  open: boolean;
  onClose: () => void;
  transfer: TransferListItem;
};

export function UpdateTransferStatusSheet({ open, onClose, transfer }: Props) {
  const updateStatus = useUpdateTransferStatus(transfer.id);
  const [status, setStatus] = useState<TransferStatus>(transfer.status);
  const [notes, setNotes] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStatus(transfer.status);
      setNotes("");
      setError(null);
    }
  }, [open, transfer]);

  const description = useMemo(() => {
    if (status === "completed")
      return `Stock will move from ${transfer.fromLocationName ?? "source"} to ${transfer.toLocationName ?? "destination"}`;
    if (status === "cancelled") return "Transfer cancelled — no stock movement";
    if (status === "in_transit")
      return "Mark as in transit — no stock movement yet";
    return "Set transfer status";
  }, [status, transfer]);

  const selectedOption = STATUS_OPTIONS.find((s) => s.value === status);

  const handleSave = async () => {
    setError(null);
    try {
      await updateStatus.mutateAsync({
        status,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (e: any) {
      setError(e.message ?? "Failed to update status");
    }
  };

  const isTerminal =
    transfer.status === "completed" || transfer.status === "cancelled";

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (pickerOpen) setPickerOpen(false);
        else onClose();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.sheet}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => {
            if (pickerOpen) setPickerOpen(false);
            else onClose();
          }}
        />

        {pickerOpen ? (
          <View style={styles.pickerSheet}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Pressable
                onPress={() => setPickerOpen(false)}
                hitSlop={8}
                style={styles.backBtn}
              >
                <Ionicons
                  name="arrow-back"
                  size={20}
                  color={Colors.foreground}
                />
              </Pressable>
              <Text style={styles.title}>Select Status</Text>
              <View style={{ width: 28 }} />
            </View>
            <FlatList
              data={STATUS_OPTIONS}
              keyExtractor={(item) => item.value}
              renderItem={({ item: opt }) => (
                <Pressable
                  style={[
                    styles.statusRow,
                    status === opt.value && styles.statusRowActive,
                  ]}
                  onPress={() => {
                    setStatus(opt.value);
                    setPickerOpen(false);
                  }}
                >
                  <View style={styles.statusRowInfo}>
                    <Text
                      style={[
                        styles.statusRowLabel,
                        status === opt.value && styles.statusRowLabelActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text style={styles.statusRowDesc}>{opt.desc}</Text>
                  </View>
                  {status === opt.value && (
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={Colors.primary}
                    />
                  )}
                </Pressable>
              )}
              ListFooterComponent={<View style={{ height: 40 }} />}
            />
          </View>
        ) : (
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <Text style={styles.title}>Update Transfer Status</Text>
                <Text style={styles.subtitle} numberOfLines={1}>
                  {transfer.fromLocationName ?? "?"} →{" "}
                  {transfer.toLocationName ?? "?"}
                </Text>
              </View>
              <Pressable onPress={onClose} hitSlop={8}>
                <Ionicons name="close" size={22} color={Colors.placeholder} />
              </Pressable>
            </View>

            <View style={styles.body}>
              {/* Description */}
              {description ? (
                <View style={styles.descBox}>
                  <Ionicons
                    name="information-circle-outline"
                    size={14}
                    color={Colors.primary}
                  />
                  <Text style={styles.descText}>{description}</Text>
                </View>
              ) : null}

              {/* Status picker */}
              <Text style={styles.label}>Status</Text>
              <Pressable
                style={[
                  styles.selectBtn,
                  isTerminal && styles.selectBtnDisabled,
                ]}
                onPress={() => !isTerminal && setPickerOpen(true)}
              >
                <Text style={styles.selectBtnText}>
                  {selectedOption?.label ?? "Select"}
                </Text>
                {!isTerminal && (
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={Colors.placeholder}
                  />
                )}
              </Pressable>

              {isTerminal && (
                <Text style={styles.terminalHint}>
                  This transfer is {transfer.status} and cannot be updated.
                </Text>
              )}

              {/* Notes */}
              <Text style={styles.label}>Notes (optional)</Text>
              <TextInput
                style={styles.input}
                value={notes}
                onChangeText={setNotes}
                placeholder="Add a note..."
                placeholderTextColor={Colors.placeholder}
                autoCapitalize="sentences"
                editable={!isTerminal}
              />

              {error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Button
                onPress={handleSave}
                loading={updateStatus.isPending}
                style={styles.submitBtn}
                disabled={isTerminal}
              >
                Update Status
              </Button>
            </View>
          </View>
        )}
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
    maxHeight: "80%",
  },
  pickerSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "60%",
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
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  headerLeft: { flex: 1, marginRight: 12 },
  backBtn: { padding: 4 },
  title: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  subtitle: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  body: { padding: 16, gap: 0 },
  descBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    padding: 12,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  descText: { flex: 1, fontSize: 12, color: Colors.foreground, lineHeight: 18 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 16,
  },
  selectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    backgroundColor: Colors.muted,
  },
  selectBtnDisabled: { opacity: 0.5 },
  selectBtnText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  terminalHint: { fontSize: 11, color: Colors.placeholder, marginTop: 6 },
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
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  statusRowActive: { backgroundColor: Colors.primaryLight },
  statusRowInfo: { flex: 1 },
  statusRowLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  statusRowLabelActive: { color: Colors.primary },
  statusRowDesc: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
});
