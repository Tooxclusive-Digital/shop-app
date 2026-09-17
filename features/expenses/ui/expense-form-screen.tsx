import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";

import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { DateField } from "@/shared/ui/date-field";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

import {
  useExpenseLookups,
  useExpenses,
  useUploadReceipt,
} from "../hooks/use-expenses";
import type { Expense, ExpenseInput } from "../types/expense.type";

/** Today as YYYY-MM-DD in the device's own timezone — a merchant
 *  recording today's spending should not be shown yesterday because UTC
 *  has not caught up. */
function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

type PickerKind = "category" | "supplier" | null;

export function ExpenseFormScreen({ expense }: { expense?: Expense | null }) {
  const isEdit = !!expense;
  const contentWidth = useContentWidth();
  const { money } = useFormatMoney();
  const { activeStoreId } = useStoreScope();

  const { categories, suppliers, createCategory, createSupplier } =
    useExpenseLookups();
  const { createExpense, updateExpense } = useExpenses({ limit: 1 });
  const uploadReceipt = useUploadReceipt();

  const [spentAt, setSpentAt] = useState(expense?.spentAt ?? today());
  const [amount, setAmount] = useState(expense?.amount ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(
    expense?.categoryId ?? null,
  );
  const [supplierId, setSupplierId] = useState<string | null>(
    expense?.supplierId ?? null,
  );
  const [note, setNote] = useState(expense?.note ?? "");
  const [receiptKey, setReceiptKey] = useState<string | null>(
    expense?.receiptKey ?? null,
  );
  const [isPrepaid, setIsPrepaid] = useState(!!expense?.coversFrom);
  const [coversFrom, setCoversFrom] = useState(expense?.coversFrom ?? "");
  const [coversTo, setCoversTo] = useState(expense?.coversTo ?? "");

  // Shown straight from the picked file: the S3 object is private, so
  // there is no readable URL until the server signs one.
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [picker, setPicker] = useState<PickerKind>(null);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const closePicker = () => {
    setPicker(null);
    setNewName("");
  };

  /**
   * What the payment works out to per month.
   *
   * Months rather than days because that is how a merchant thinks about
   * rent — and "₦200,000 per month across 12 months" makes a mistyped end
   * date obvious in a way a date range does not.
   */
  const perMonth = useMemo(() => {
    const total = Number(amount);
    if (!isPrepaid || !coversFrom || !coversTo || !Number.isFinite(total)) {
      return null;
    }
    if (total <= 0 || coversTo < coversFrom) return null;

    const from = new Date(`${coversFrom}T00:00:00`);
    const to = new Date(`${coversTo}T00:00:00`);
    const days = Math.round((to.getTime() - from.getTime()) / 86400000) + 1;
    if (days < 1) return null;

    const months = Math.max(1, Math.round(days / 30.44));
    return { amount: total / months, months };
  }, [isPrepaid, coversFrom, coversTo, amount]);

  const categoryName =
    categories.find((c) => c.id === categoryId)?.name ?? null;
  const supplierName = suppliers.find((s) => s.id === supplierId)?.name ?? null;

  const attachReceipt = async (fromCamera: boolean) => {
    setSourceOpen(false);
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Permission needed",
        fromCamera
          ? "Allow camera access to photograph a receipt."
          : "Allow photo access to attach a receipt.",
      );
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          quality: 0.7,
        });

    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];

    try {
      const key = await uploadReceipt.mutateAsync({
        uri: asset.uri,
        name: asset.fileName ?? `receipt-${Date.now()}.jpg`,
        type: asset.mimeType ?? "image/jpeg",
      });
      setReceiptKey(key);
      setReceiptPreview(asset.uri);
    } catch (err) {
      setError(getApiErrorMessage(err) ?? "Could not upload that receipt");
    }
  };

  const addLookup = async () => {
    const name = newName.trim();
    if (!name) return;

    try {
      if (picker === "category") {
        const created = await createCategory.mutateAsync(name);
        setCategoryId(created.id);
      } else if (picker === "supplier") {
        const created = await createSupplier.mutateAsync(name);
        setSupplierId(created.id);
      }
      closePicker();
    } catch (err) {
      setError(getApiErrorMessage(err) ?? "Could not add that");
    }
  };

  const save = async () => {
    // Checked here rather than by a schema: three fields, and the message
    // is more useful pointing at the specific one.
    if (!spentAt) return setError("Pick the date it was spent");
    if (!amount.trim() || Number(amount) <= 0) {
      return setError("Enter an amount greater than zero");
    }
    if (!categoryId) return setError("Choose a category");
    if (isPrepaid) {
      if (!coversFrom || !coversTo) {
        return setError("A period needs both a start and an end date");
      }
      if (coversTo < coversFrom) {
        return setError("The period ends before it starts");
      }
    }

    setError(null);
    const payload: ExpenseInput = {
      spentAt,
      amount: amount.trim(),
      categoryId,
      supplierId: supplierId ?? null,
      note: note.trim() || null,
      receiptKey,
      storeId: activeStoreId,
      // Null clears it, turning a prepaid expense back into a one-off.
      coversFrom: isPrepaid ? coversFrom : null,
      coversTo: isPrepaid ? coversTo : null,
    };

    try {
      if (isEdit && expense) {
        await updateExpense.mutateAsync({ id: expense.id, payload });
      } else {
        await createExpense.mutateAsync(payload);
      }
      router.back();
    } catch (err) {
      setError(getApiErrorMessage(err) ?? "Could not save that expense");
    }
  };

  const isSaving = createExpense.isPending || updateExpense.isPending;
  const options = picker === "category" ? categories : suppliers;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title={isEdit ? "Edit expense" : "Record an expense"}
          onBack={() => router.back()}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.field}>
          <Text style={styles.label}>Date</Text>
          <DateField value={spentAt} onChange={setSpentAt} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Amount</Text>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            placeholderTextColor={Colors.placeholder}
            keyboardType="decimal-pad"
            style={styles.input}
          />
        </View>

        <Picker
          label="Category"
          value={categoryName}
          placeholder="Rent, Transport, Data…"
          onPress={() => setPicker("category")}
        />

        <Picker
          label="Supplier"
          optional
          value={supplierName}
          placeholder="Who you paid"
          onPress={() => setPicker("supplier")}
        />

        {/* Rent, insurance and annual subscriptions are usually paid a
            year or two upfront here. Marked as covering a period, Profit
            & Loss spreads the amount across the months it covers rather
            than dropping all of it into one. */}
        <View style={styles.field}>
          <Pressable
            style={styles.checkRow}
            onPress={() => setIsPrepaid((v) => !v)}
          >
            <View style={[styles.checkbox, isPrepaid && styles.checkboxOn]}>
              {isPrepaid ? (
                <Feather name="check" size={12} color="#fff" />
              ) : null}
            </View>
            <View style={styles.checkText}>
              <Text style={styles.checkLabel}>This covers a period</Text>
              <Text style={styles.checkHint}>
                For rent, insurance or anything paid upfront
              </Text>
            </View>
          </Pressable>

          {isPrepaid ? (
            <View style={styles.prepaid}>
              <View style={styles.field}>
                <Text style={styles.label}>From</Text>
                <DateField value={coversFrom} onChange={setCoversFrom} />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>To</Text>
                <DateField value={coversTo} onChange={setCoversTo} />
              </View>
              {perMonth ? (
                <Text style={styles.perMonth}>
                  {money(perMonth.amount)} per month across {perMonth.months}{" "}
                  {perMonth.months === 1 ? "month" : "months"}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>
            Note <Text style={styles.optional}>optional</Text>
          </Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Anything worth remembering about this one"
            placeholderTextColor={Colors.placeholder}
            multiline
            maxLength={500}
            style={[styles.input, styles.textarea]}
          />
        </View>

        {/* Follows the collection-image pattern: a dashed box that
            becomes a preview with Change and Remove beneath it. */}
        <View style={styles.field}>
          <Text style={styles.label}>
            Receipt <Text style={styles.optional}>optional</Text>
          </Text>

          {receiptPreview || receiptKey ? (
            <View style={styles.receiptContainer}>
              {receiptPreview ? (
                <Image
                  source={{ uri: receiptPreview }}
                  style={styles.receiptImage}
                  resizeMode="cover"
                />
              ) : (
                // An existing receipt on an edited expense: the file is
                // private and needs a signed URL, which the list does not
                // carry, so the attachment is stated rather than shown.
                <View style={styles.receiptStored}>
                  <Feather name="paperclip" size={20} color={Colors.primary} />
                  <Text style={styles.receiptStoredText}>
                    Receipt attached
                  </Text>
                </View>
              )}

              <View style={styles.receiptActions}>
                <Pressable
                  style={styles.receiptBtn}
                  onPress={() => setSourceOpen(true)}
                  disabled={uploadReceipt.isPending}
                >
                  {uploadReceipt.isPending ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <>
                      <Feather name="camera" size={16} color={Colors.primary} />
                      <Text style={styles.receiptBtnText}>Change</Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  style={[styles.receiptBtn, styles.receiptBtnDestructive]}
                  // Confirmed, like every other image removal in the app
                  // (see collection-image-upload): the receipt is often
                  // the only record of the expense.
                  onPress={() =>
                    Alert.alert(
                      "Remove receipt",
                      "Are you sure you want to remove this receipt?",
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Remove",
                          style: "destructive",
                          onPress: () => {
                            setReceiptKey(null);
                            setReceiptPreview(null);
                          },
                        },
                      ],
                    )
                  }
                  disabled={uploadReceipt.isPending}
                >
                  <Feather name="trash-2" size={16} color={Colors.error} />
                  <Text
                    style={[styles.receiptBtnText, { color: Colors.error }]}
                  >
                    Remove
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              style={[
                styles.uploadBox,
                uploadReceipt.isPending && styles.uploadBoxDisabled,
              ]}
              onPress={() => setSourceOpen(true)}
              disabled={uploadReceipt.isPending}
            >
              {uploadReceipt.isPending ? (
                <View style={styles.uploadingBox}>
                  <ActivityIndicator color={Colors.primary} />
                  <Text style={styles.uploadingText}>Uploading…</Text>
                </View>
              ) : (
                <>
                  <View style={styles.uploadIcon}>
                    <Feather name="camera" size={24} color={Colors.primary} />
                  </View>
                  <Text style={styles.uploadTitle}>Add receipt</Text>
                  <Text style={styles.uploadHint}>
                    Photograph it, or choose one from your phone
                  </Text>
                </>
              )}
            </Pressable>
          )}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {/* In the scroll, not pinned: no other form screen in the app
            keeps a footer bar, and on a short screen it covered the
            fields it was meant to submit. Back is the header's job. */}
        <View style={styles.actions}>
          <Button onPress={save} loading={isSaving}>
            <Text style={styles.saveText}>
              {isEdit ? "Save changes" : "Record expense"}
            </Text>
          </Button>
        </View>
      </ScrollView>
        </KeyboardAvoidingView>
      </View>

      <SheetModal visible={picker !== null} onClose={() => setPicker(null)}>
        <Text style={styles.sheetTitle}>
          {picker === "category" ? "Category" : "Supplier"}
        </Text>

        <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
          {options.map((o) => (
            <Pressable
              key={o.id}
              style={styles.pickerRow}
              onPress={() => {
                if (picker === "category") setCategoryId(o.id);
                else setSupplierId(o.id);
                closePicker();
              }}
            >
              <Text style={styles.pickerRowText}>{o.name}</Text>
            </Pressable>
          ))}
          {picker === "supplier" && supplierId ? (
            <Pressable
              style={styles.pickerRow}
              onPress={() => {
                setSupplierId(null);
                closePicker();
              }}
            >
              <Text style={styles.pickerClear}>Clear</Text>
            </Pressable>
          ) : null}
        </ScrollView>

        {/* Adding one here adds it *for* this expense, so it is selected
            straight away rather than leaving the merchant to find it. */}
        <View style={styles.addRow}>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder={
              picker === "category" ? "New category" : "New supplier"
            }
            placeholderTextColor={Colors.placeholder}
            style={[styles.input, styles.addInput]}
            onSubmitEditing={addLookup}
            returnKeyType="done"
          />
          <Button
            fullWidth={false}
            onPress={addLookup}
            disabled={!newName.trim()}
            loading={createCategory.isPending || createSupplier.isPending}
          >
            <Feather name="plus" size={18} color="#fff" />
          </Button>
        </View>
      </SheetModal>

      {/* Camera first: the receipt is usually in the merchant's hand at
          the moment they record the expense. */}
      <SheetModal visible={sourceOpen} onClose={() => setSourceOpen(false)}>
        <Text style={styles.sheetTitle}>Add receipt</Text>
        <Pressable
          style={styles.sourceRow}
          onPress={() => attachReceipt(true)}
        >
          <Feather name="camera" size={18} color={Colors.foreground} />
          <Text style={styles.sourceText}>Take a photo</Text>
        </Pressable>
        <Pressable
          style={styles.sourceRow}
          onPress={() => attachReceipt(false)}
        >
          <Feather name="image" size={18} color={Colors.foreground} />
          <Text style={styles.sourceText}>Choose from phone</Text>
        </Pressable>
      </SheetModal>
    </SafeAreaView>
  );
}

function Picker({
  label,
  value,
  placeholder,
  optional,
  onPress,
}: {
  label: string;
  value: string | null;
  placeholder: string;
  optional?: boolean;
  onPress: () => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label} {optional ? <Text style={styles.optional}>optional</Text> : null}
      </Text>
      <Pressable style={styles.select} onPress={onPress}>
        <Text style={value ? styles.selectValue : styles.selectPlaceholder}>
          {value ?? placeholder}
        </Text>
        <Feather name="chevron-down" size={16} color={Colors.placeholder} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 32 },

  field: { gap: 6 },
  // Matches the other form screens (service-form, location-form): small
  // uppercase placeholder-grey, not sentence-case muted.
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.3,
    marginBottom: 6,
  },
  optional: { fontWeight: "400", color: Colors.placeholder },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: Colors.foreground,
    backgroundColor: Colors.card,
  },
  textarea: { height: 96, paddingTop: 12, textAlignVertical: "top" },

  select: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.card,
  },
  selectValue: { fontSize: 15, color: Colors.foreground },
  selectPlaceholder: { fontSize: 15, color: Colors.placeholder },

  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkboxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  checkText: { flex: 1 },
  checkLabel: { fontSize: 14, color: Colors.foreground },
  checkHint: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  prepaid: { gap: 12, marginTop: 12 },
  perMonth: { fontSize: 12, color: Colors.foregroundMuted },

  receiptContainer: { gap: 10 },
  receiptImage: { width: "100%", height: 180, borderRadius: 12 },
  receiptStored: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 80,
    borderRadius: 12,
    backgroundColor: Colors.muted,
  },
  receiptStoredText: { fontSize: 14, color: Colors.foreground },
  receiptActions: { flexDirection: "row", gap: 10 },
  receiptBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  receiptBtnDestructive: {
    backgroundColor: Colors.errorLight,
    borderColor: Colors.error,
  },
  receiptBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  uploadBox: {
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
    borderRadius: 12,
    paddingVertical: 32,
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.muted,
  },
  uploadBoxDisabled: { opacity: 0.6 },
  uploadingBox: { alignItems: "center", gap: 8 },
  uploadingText: { fontSize: 13, color: Colors.placeholder },
  uploadIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadTitle: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  uploadHint: {
    fontSize: 12,
    color: Colors.placeholder,
    textAlign: "center",
    paddingHorizontal: 16,
  },
  sourceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  sourceText: { fontSize: 15, color: Colors.foreground },

  error: { fontSize: 13, color: Colors.error },

  actions: {
    marginTop: 24,
    paddingBottom: 8,
    borderTopWidth: 0,
    borderTopColor: Colors.border,
    backgroundColor: Colors.card,
  },
  cancelText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  saveText: { fontSize: 14, fontWeight: "600", color: "#fff" },

  sheetTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.foreground,
    marginBottom: 12,
  },
  pickerList: { maxHeight: 280 },
  pickerRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  pickerRowText: { fontSize: 15, color: Colors.foreground },
  pickerClear: { fontSize: 15, color: Colors.placeholder },
  addRow: { flexDirection: "row", gap: 8, marginTop: 12, alignItems: "center" },
  addInput: { flex: 1 },
});
