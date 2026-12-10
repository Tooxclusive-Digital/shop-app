import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { Button } from "@/shared/ui/button";
import { Toggle } from "@/shared/ui/toggle";
import { useContentWidth } from "@/shared/ui/content-container";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  useListBankAccounts,
  useListBanks,
  useResolveAccount,
  useCreateBankAccount,
  useUpdateBankAccount,
  type PaystackBank,
  type BankAccount,
} from "../hooks/use-bank-accounts";
import { BankPickerSheet } from "./bank-picker-sheet";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

const ACCOUNT_NUMBER_LENGTH = 10;

/**
 * Resolves the record before the form mounts.
 *
 * Split this way so the form's state can be initialised from the account
 * rather than synced into it by an effect — syncing is what the repo's
 * set-state-in-effect rule exists to prevent, and it's also how a late
 * arrival can overwrite something the merchant already typed.
 */
export function BankAccountFormScreen({ accountId }: { accountId?: string }) {
  const isEdit = !!accountId;
  const { data: accounts = [], isLoading } = useListBankAccounts();

  const existing = useMemo(
    () => (isEdit ? accounts.find((a) => a.id === accountId) : undefined),
    [accounts, accountId, isEdit],
  );

  if (isEdit && !existing) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        <WashHeader title="Bank account" onBack={() => router.back()} />
        <View style={styles.loading}>
          {isLoading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <Text style={styles.hint}>That account no longer exists.</Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return <BankAccountForm accountId={accountId} existing={existing} />;
}

function BankAccountForm({
  accountId,
  existing,
}: {
  accountId?: string;
  existing?: BankAccount;
}) {
  const contentWidth = useContentWidth();
  const isEdit = !!accountId;
  const { activeStoreCurrency } = useStoreScope();
  // Cached by the screen above: which account takes card payments now.
  const { data: accounts = [] } = useListBankAccounts();

  // An account keeps the currency it was created with; a new one takes the
  // active store's.
  const currency = existing?.currency ?? activeStoreCurrency;
  const { data: banks = [], isLoading: loadingBanks } = useListBanks(currency);

  /**
   * Whether this currency can be verified at all.
   *
   * Paystack lists 283 banks for NGN and none for GBP, so an empty list is
   * the signal to fall back to a typed bank name rather than an error. A UK
   * merchant must still be able to save an account — it appears on invoices
   * and in booking deposit emails, neither of which involve Paystack.
   */
  const canVerify = !loadingBanks && banks.length > 0;

  const resolve = useResolveAccount();
  const createMut = useCreateBankAccount();
  const updateMut = useUpdateBankAccount();

  // Initial state comes straight from the record rather than being synced
  // into state by an effect — the screen only mounts once the record is
  // loaded (see the guard below), so there is nothing to sync later.
  const [label, setLabel] = useState(existing?.label ?? "");
  const [bankCode, setBankCode] = useState<string | null>(
    existing?.bankCode ?? null,
  );
  const [bankName, setBankName] = useState(existing?.bankName ?? "");
  const [accountNumber, setAccountNumber] = useState(
    existing?.accountNumber ?? "",
  );
  const [accountName, setAccountName] = useState(existing?.accountName ?? "");
  const [sortCode, setSortCode] = useState(existing?.sortCode ?? "");
  const [verified, setVerified] = useState(!!existing?.verifiedAt);
  const [usableForInvoice, setUsableForInvoice] = useState(
    existing?.usableForInvoice ?? true,
  );
  const [usableForCheckout, setUsableForCheckout] = useState(
    existing?.usableForCheckout ?? false,
  );
  const [defaultForCard, setDefaultForCard] = useState(
    existing?.defaultForCard ?? false,
  );
  // The account card payments go into now, if another: turning this on
  // moves it from there (one per store, as admin).
  const currentCardAccount =
    accounts.find((a) => a.defaultForCard && a.id !== existing?.id) ?? null;
  const [instructions, setInstructions] = useState(
    existing?.instructions ?? "",
  );
  const [requireProof, setRequireProof] = useState(
    existing?.requireProof ?? true,
  );

  const [bankSheetOpen, setBankSheetOpen] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Resolve as soon as both parts are present, so the merchant sees whose
  // account it is before saving rather than after a rejected submit.
  useEffect(() => {
    if (!canVerify) return;

    // Don't re-resolve a saved, unchanged account: it was verified when it
    // was created, and a slow or failing Paystack call would otherwise clear
    // the name and leave a required field empty.
    if (
      existing?.accountNumber === accountNumber &&
      existing?.bankCode === bankCode
    ) {
      return;
    }

    // An incomplete pair can't be verified — derived below rather than
    // written into state here, since that's a fact about the current values
    // rather than something to remember.
    if (!bankCode || accountNumber.length !== ACCOUNT_NUMBER_LENGTH) return;

    let cancelled = false;

    resolve
      .mutateAsync({ accountNumber, bankCode })
      .then((r) => {
        if (cancelled) return;
        setResolveError(null);
        if (r.accountName) {
          setAccountName(r.accountName);
          setVerified(true);
        }
      })
      .catch((e: any) => {
        if (cancelled) return;
        setVerified(false);
        setResolveError(
          e?.response?.data?.message ??
            "Couldn't find that account. Check the number and bank.",
        );
      });

    return () => {
      cancelled = true;
    };
    // resolve is a mutation object with an unstable identity; depending on it
    // would re-run this on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankCode, accountNumber, canVerify, existing]);

  // Verification belongs to one specific number + bank pairing, so it only
  // counts while those are complete. Changing either drops it without an
  // effect having to notice.
  const isVerified =
    verified &&
    !!bankCode &&
    (!canVerify || accountNumber.length === ACCOUNT_NUMBER_LENGTH);

  const canSubmit =
    !!label.trim() &&
    !!bankName.trim() &&
    !!accountNumber.trim() &&
    !!accountName.trim() &&
    !saving;

  const onSubmit = async () => {
    setSaving(true);
    const payload = {
      label: label.trim(),
      bankName: bankName.trim(),
      bankCode,
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim(),
      sortCode: sortCode.trim() || null,
      verified: isVerified,
      usableForInvoice,
      usableForCheckout,
      defaultForCard,
      instructions: instructions.trim() || null,
      requireProof,
    };

    try {
      if (isEdit && accountId) {
        await updateMut.mutateAsync({ id: accountId, ...payload });
      } else {
        await createMut.mutateAsync(payload);
      }
      router.back();
    } catch (e: any) {
      Alert.alert(
        "Couldn't save",
        e?.response?.data?.message ?? "Something went wrong. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSelectBank = (bank: PaystackBank) => {
    setBankCode(bank.code);
    // The name is what appears on invoices and in deposit emails, so it's
    // stored alongside the code rather than looked up again at render time.
    setBankName(bank.name);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title={isEdit ? "Edit account" : "Add account"}
          onBack={() => router.back()}
        />

        <KeyboardAwareScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.field}>
            <Text style={styles.label}>Label</Text>
            <TextInput
              style={styles.input}
              value={label}
              onChangeText={setLabel}
              placeholder="Main account"
              placeholderTextColor={Colors.placeholder}
            />
            <Text style={styles.hint}>
              Only you see this. It helps tell accounts apart.
            </Text>
          </View>

          {/* Bank: a picker where Paystack covers the currency, free text
              where it doesn't. */}
          <View style={styles.field}>
            <Text style={styles.label}>Bank</Text>
            {canVerify ? (
              <Pressable
                style={styles.pickerBtn}
                onPress={() => setBankSheetOpen(true)}
              >
                <Text
                  style={bankName ? styles.pickerValue : styles.pickerPlaceholder}
                  numberOfLines={1}
                >
                  {bankName || "Select a bank"}
                </Text>
                <Feather
                  name="chevron-down"
                  size={18}
                  color={Colors.placeholder}
                />
              </Pressable>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  value={bankName}
                  onChangeText={setBankName}
                  placeholder="e.g. Monzo, Barclays"
                  placeholderTextColor={Colors.placeholder}
                />
                <Text style={styles.hint}>
                  The bank, not the account holder. We can only check these
                  automatically for Nigerian banks.
                </Text>
              </>
            )}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Account number</Text>
            <TextInput
              style={styles.input}
              value={accountNumber}
              onChangeText={(v) =>
                setAccountNumber(canVerify ? v.replace(/\D/g, "") : v)
              }
              keyboardType={canVerify ? "number-pad" : "default"}
              maxLength={canVerify ? ACCOUNT_NUMBER_LENGTH : undefined}
              placeholder="0123456789"
              placeholderTextColor={Colors.placeholder}
            />
          </View>

          {/* Sort code, only where verification isn't available. A Nigerian
              NUBAN needs no equivalent, but a UK customer can't transfer
              without one — and it appears in booking deposit emails. */}
          {!canVerify && (
            <View style={styles.field}>
              <Text style={styles.label}>Sort code</Text>
              <TextInput
                style={styles.input}
                value={sortCode}
                onChangeText={setSortCode}
                placeholder="00-00-00"
                placeholderTextColor={Colors.placeholder}
              />
              <Text style={styles.hint}>
                Shown to customers paying by transfer.
              </Text>
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Account name</Text>
            {canVerify ? (
              <>
                {resolve.isPending ? (
                  <Text style={styles.hint}>Checking account…</Text>
                ) : isVerified && accountName ? (
                  <View style={styles.verifiedBox}>
                    <Feather name="check" size={16} color="#15803d" />
                    <Text style={styles.verifiedText}>{accountName}</Text>
                  </View>
                ) : resolveError ? (
                  <Text style={styles.errorText}>{resolveError}</Text>
                ) : (
                  <Text style={styles.hint}>
                    Pick a bank and enter the account number to check the name.
                  </Text>
                )}
              </>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  value={accountName}
                  onChangeText={setAccountName}
                  placeholder="The name on the account"
                  placeholderTextColor={Colors.placeholder}
                />
                <Text style={styles.hint}>
                  The person or business the account belongs to.
                </Text>
              </>
            )}
          </View>

          <View style={styles.group}>
            <Text style={styles.groupTitle}>Where this account is used</Text>

            <View style={styles.toggleRow}>
              <View style={styles.toggleLabel}>
                <Text style={styles.toggleTitle}>Invoices &amp; quotes</Text>
                <Text style={styles.hint}>
                  Available to pick when issuing an invoice.
                </Text>
              </View>
              <Toggle
                value={usableForInvoice}
                onValueChange={setUsableForInvoice}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleLabel}>
                <Text style={styles.toggleTitle}>Checkout &amp; bookings</Text>
                <Text style={styles.hint}>
                  Shown to customers paying by bank transfer. Only one account
                  can do this at a time.
                </Text>
              </View>
              <Toggle
                value={usableForCheckout}
                onValueChange={setUsableForCheckout}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleLabel}>
                <Text style={styles.toggleTitle}>Card payments</Text>
                <Text style={styles.hint}>
                  Card payments taken on your POS machine are recorded as paid
                  into this account.
                  {currentCardAccount
                    ? ` Turning this on moves it from ${currentCardAccount.label}.`
                    : ""}
                </Text>
              </View>
              <Toggle value={defaultForCard} onValueChange={setDefaultForCard} />
            </View>
          </View>

          {usableForCheckout && (
            <View style={styles.group}>
              <View style={styles.field}>
                <Text style={styles.label}>Instructions (optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={instructions}
                  onChangeText={setInstructions}
                  multiline
                  placeholder="Anything the customer should include, like using their order number as the reference."
                  placeholderTextColor={Colors.placeholder}
                />
              </View>

              <View style={styles.toggleRow}>
                <View style={styles.toggleLabel}>
                  <Text style={styles.toggleTitle}>Ask for proof</Text>
                  <Text style={styles.hint}>
                    Customers upload a receipt after transferring.
                  </Text>
                </View>
                <Toggle value={requireProof} onValueChange={setRequireProof} />
              </View>
            </View>
          )}

          <Button onPress={onSubmit} disabled={!canSubmit} loading={saving}>
            {isEdit ? "Save changes" : "Add account"}
          </Button>

          <View style={{ height: 40 }} />
        </KeyboardAwareScrollView>
      </View>

      <BankPickerSheet
        open={bankSheetOpen}
        onClose={() => setBankSheetOpen(false)}
        banks={banks}
        selectedCode={bankCode}
        onSelect={handleSelectBank}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, gap: 18 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.foreground,
    backgroundColor: Colors.card,
  },
  textArea: { minHeight: 80, textAlignVertical: "top" },
  hint: { fontSize: 12, color: Colors.foregroundMuted, lineHeight: 17 },
  errorText: { fontSize: 13, color: Colors.error },
  pickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 14,
    backgroundColor: Colors.card,
  },
  pickerValue: { flex: 1, fontSize: 15, color: Colors.foreground },
  pickerPlaceholder: { flex: 1, fontSize: 15, color: Colors.placeholder },
  verifiedBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#dcfce7",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  verifiedText: { fontSize: 15, fontWeight: "600", color: "#15803d" },
  group: { gap: 14 },
  groupTitle: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  toggleLabel: { flex: 1, gap: 2 },
  toggleTitle: { fontSize: 14, color: Colors.foreground },
});
