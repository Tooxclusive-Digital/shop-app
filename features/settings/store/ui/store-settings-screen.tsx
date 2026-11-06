import { StoreBookingsSection } from "./store-bookings-section";
import { usePlanFeature } from "@/features/subscriptions/hooks/use-plan-feature";
import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Image,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Colors } from "@/shared/constants/colors";
import { useContentWidth } from "@/shared/ui/content-container";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { SkeletonDetailCard } from "@/shared/ui/skeleton";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Toggle } from "@/shared/ui/toggle";
import { Button } from "@/shared/ui/button";
import { BackBar } from "@/shared/ui/back-bar";
import { SectionHeading } from "@/shared/ui/section-heading";
import { KeyValueRow } from "@/shared/ui/key-value-row";
import { SwitchRow } from "@/shared/ui/switch-row";
import { EditTextSheet } from "@/shared/ui/edit-text-sheet";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import {
  CURRENCY_LABELS,
  DISPLAY_CURRENCIES,
  LOCALE_OPTIONS,
  MARGIN_NOTE,
  offeredCurrencies,
} from "../config/store-settings.config";
import {
  useStoreDetails,
  useUpdateStore,
  type StoreDetails,
  type UpdateStorePayload,
} from "../hooks/use-store-settings";
import { useStoreEmailRecipients } from "../hooks/use-store-email-recipients";

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

function Empty({ label = "Add" }: { label?: string }) {
  return <Text style={styles.empty}>{label}</Text>;
}

/**
 * Settings for the store picked in the store switcher, mirroring admin's
 * Store settings page: name and email, who gets the store's emails, the
 * currency (locked: prices are saved in it), visitors' currencies, the
 * language, the store image, and whether the storefront is online.
 *
 * Redesign (2026-11-06): rows you tap and switches, each saving on its
 * own, in place of one long form with a Save button at the bottom.
 */
function StoreSettingsScreenInner() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const canEdit = permissions.includes("stores.update");
  const canCreate = permissions.includes("stores.create");
  const { data: store, isLoading } = useStoreDetails(activeStoreId);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.contentColumn, contentWidth]}>
        {/* New store sits here, as on admin's Store settings (#103). */}
        <BackBar
          right={
            canCreate ? (
              <Pressable
                style={({ pressed }) => [
                  styles.newStoreBtn,
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  router.push("/(screens)/settings/new-store" as any)
                }
                accessibilityRole="button"
              >
                <Feather name="plus" size={16} color={Colors.primary} />
                <Text style={styles.newStoreText}>New store</Text>
              </Pressable>
            ) : undefined
          }
        />
        {isLoading || !store ? (
          <KeyboardAwareScrollView contentContainerStyle={styles.content}>
            <SkeletonDetailCard rows={3} />
            <SkeletonDetailCard rows={3} />
          </KeyboardAwareScrollView>
        ) : (
          <StoreSettingsRows key={store.id} store={store} canEdit={canEdit} />
        )}
      </View>
    </SafeAreaView>
  );
}

type Sheet = "name" | "email" | "locale" | "currencies" | "image" | null;

function StoreSettingsRows({
  store,
  canEdit,
}: {
  store: StoreDetails;
  canEdit: boolean;
}) {
  const update = useUpdateStore(store.id);
  const { hasAccess: hasBookingsFeature } = usePlanFeature("bookings");
  const { recipients } = useStoreEmailRecipients(store.id);
  const [sheet, setSheet] = useState<Sheet>(null);

  const own = (store.defaultCurrency ?? "NGN").toUpperCase();
  const offered = offeredCurrencies(
    store.defaultCurrency,
    store.supportedCurrencies,
  );
  // A locale saved outside the list (plain "en") reads as its language.
  const localeLabel =
    LOCALE_OPTIONS.find((o) => o.value === store.defaultLocale)?.label ??
    (store.defaultLocale?.startsWith("fr")
      ? "French"
      : store.defaultLocale
        ? "English"
        : "English (Nigeria)");
  // The store email itself plus anyone added.
  const emailPeople = (store.storeEmail ? 1 : 0) + recipients.length;

  const save = (payload: UpdateStorePayload) => update.mutateAsync(payload);
  const saveOrAlert = async (payload: UpdateStorePayload) => {
    try {
      await save(payload);
    } catch (e) {
      Alert.alert(
        "Not saved",
        getApiErrorMessage(e) ?? "That didn't save. Try again.",
      );
    }
  };

  const open = (s: Sheet) => (canEdit ? () => setSheet(s) : undefined);

  const pickImage = async () => {
    setSheet(null);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.85,
      base64: true,
    });
    const asset = result.canceled ? null : result.assets?.[0];
    if (!asset?.base64) return;
    await saveOrAlert({
      base64Image: `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}`,
    });
  };

  const setOnline = (on: boolean) => {
    if (on) return saveOrAlert({ isActive: true });
    const off = () => saveOrAlert({ isActive: false });
    // Taking the website down is a big step: ask first.
    if (Platform.OS === "web") {
      if (
        window.confirm(
          "Take the store offline? Shoppers won't be able to see it.",
        )
      )
        off();
      return;
    }
    Alert.alert(
      "Take the store offline?",
      "Shoppers won't be able to see your website until you turn it back on.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Take offline", style: "destructive", onPress: off },
      ],
    );
  };

  return (
    <>
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title} accessibilityRole="header">
          Store settings
        </Text>

        <View style={styles.section}>
          <SectionHeading title="Store" />
          <View>
            <KeyValueRow
              label="Name"
              value={store.name || <Empty />}
              onPress={open("name")}
            />
            <KeyValueRow
              label="Email"
              value={store.storeEmail || <Empty />}
              onPress={open("email")}
            />
            <KeyValueRow
              label="Image"
              value={
                store.imageUrl ? (
                  <Image
                    source={{ uri: store.imageUrl }}
                    style={styles.thumb}
                    resizeMode="contain"
                  />
                ) : (
                  <Empty />
                )
              }
              onPress={
                canEdit
                  ? () => (store.imageUrl ? setSheet("image") : pickImage())
                  : undefined
              }
              accessibilityLabel="Change store image"
              last
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeading title="Who gets the store's emails" />
          <KeyValueRow
            label="Paid orders, quotes, bookings"
            value={
              emailPeople ? (
                `${emailPeople} ${emailPeople === 1 ? "address" : "addresses"}`
              ) : (
                <Empty label="None" />
              )
            }
            onPress={() =>
              router.push("/(screens)/settings/store-emails" as any)
            }
            accessibilityLabel="Who gets the store's emails"
            last
          />
        </View>

        <View style={styles.section}>
          <SectionHeading title="Money and language" />
          <View>
            <KeyValueRow
              label="Currency"
              value={
                <View style={styles.locked}>
                  <Text style={styles.lockedText}>
                    {CURRENCY_LABELS[own] ?? own}
                  </Text>
                  <Feather name="lock" size={15} color={Colors.placeholder} />
                </View>
              }
            />
            <KeyValueRow
              label="Visitors' currencies"
              value={
                offered.length ? offered.join(", ") : <Empty label="Off" />
              }
              onPress={open("currencies")}
            />
            <KeyValueRow
              label="Language"
              value={localeLabel}
              onPress={open("locale")}
              last
            />
          </View>
          <Text style={styles.note}>
            Prices are saved in your currency, so it can&apos;t change.
          </Text>
        </View>

        <View style={styles.section}>
          <SectionHeading title="Selling" />
          <View>
            <SwitchRow
              label="Store is online"
              hint="Turn off to take the website down."
              value={!!store.isActive}
              onValueChange={setOnline}
              disabled={!canEdit || update.isPending}
              last={!hasBookingsFeature}
            />
            {/* Bookings are per store (admin #106), when the plan has them. */}
            {hasBookingsFeature && (
              <StoreBookingsSection storeId={store.id} canEdit={canEdit} last />
            )}
          </View>
        </View>

        {!canEdit && (
          <Text style={styles.note}>
            You can view these settings but not change them.
          </Text>
        )}
      </KeyboardAwareScrollView>

      {sheet === "name" && (
        <EditTextSheet
          title="Store name"
          initialValue={store.name ?? ""}
          placeholder="My Store"
          autoCapitalize="words"
          validate={(v) => (v ? null : "Enter a store name")}
          onSave={(name) => save({ name })}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "email" && (
        <EditTextSheet
          title="Store email"
          initialValue={store.storeEmail ?? ""}
          placeholder="store@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          hint="Customers' replies come here."
          validate={(v) =>
            EMAIL_PATTERN.test(v) ? null : "Enter a valid email address"
          }
          onSave={(storeEmail) => save({ storeEmail })}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "currencies" && (
        <VisitorCurrenciesSheet
          own={own}
          initial={offered}
          onSave={(supportedCurrencies) => save({ supportedCurrencies })}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "locale" && (
        <SheetModal visible onClose={() => setSheet(null)}>
          <Text style={styles.sheetTitle}>Language</Text>
          {LOCALE_OPTIONS.map((o) => (
            <Pressable
              key={o.value}
              style={({ pressed }) => [
                styles.sheetRow,
                pressed && styles.pressed,
              ]}
              onPress={() => {
                setSheet(null);
                if (o.value !== store.defaultLocale) {
                  saveOrAlert({ defaultLocale: o.value });
                }
              }}
            >
              <Text style={styles.sheetRowText}>{o.label}</Text>
              {store.defaultLocale === o.value ? (
                <Feather name="check" size={18} color={Colors.primary} />
              ) : null}
            </Pressable>
          ))}
        </SheetModal>
      )}
      {sheet === "image" && (
        <SheetModal visible onClose={() => setSheet(null)}>
          <Text style={styles.sheetTitle}>Store image</Text>
          <Pressable
            style={({ pressed }) => [
              styles.sheetRow,
              pressed && styles.pressed,
            ]}
            onPress={pickImage}
          >
            <Text style={styles.sheetRowText}>Choose a new image</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.sheetRow,
              pressed && styles.pressed,
            ]}
            onPress={() => {
              setSheet(null);
              saveOrAlert({ removeImage: true });
            }}
          >
            <Text style={[styles.sheetRowText, styles.destructive]}>
              Remove image
            </Text>
          </Pressable>
        </SheetModal>
      )}
    </>
  );
}

/**
 * Which other currencies shoppers can see and pay in through SalesCenta.
 * Off saves an empty list; the store's own currency is never sent (prices
 * are saved in it, and the backend refuses a change).
 */
function VisitorCurrenciesSheet({
  own,
  initial,
  onSave,
  onClose,
}: {
  own: string;
  initial: string[];
  onSave: (currencies: string[]) => Promise<unknown>;
  onClose: () => void;
}) {
  const [on, setOn] = useState(initial.length > 0);
  const [codes, setCodes] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const example = own === "GBP" ? "$24.99" : "£24.99";

  const toggle = (code: string) => {
    setError(null);
    setCodes((c) =>
      c.includes(code) ? c.filter((x) => x !== code) : [...c, code],
    );
  };

  const submit = async () => {
    if (on && codes.length === 0) {
      return setError("Choose at least one currency, or turn this off.");
    }
    setSaving(true);
    try {
      await onSave(on ? codes : []);
      onClose();
    } catch (e) {
      setError(getApiErrorMessage(e) ?? "That didn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SheetModal visible onClose={onClose}>
      <Text style={styles.sheetTitle}>Visitors&apos; currencies</Text>
      <View style={styles.sheetBody}>
        <View style={styles.switchLine}>
          <Text style={styles.sheetHint}>
            Shoppers abroad see and pay in their currency, such as {example},
            through SalesCenta. You&apos;re paid your {own} price.
          </Text>
          <Toggle
            value={on}
            onValueChange={(v) => {
              setOn(v);
              setError(null);
            }}
            accessibilityLabel="Show prices in visitors' currencies"
          />
        </View>
        {on &&
          DISPLAY_CURRENCIES.filter((c) => c !== own).map((code) => {
            const checked = codes.includes(code);
            return (
              <Pressable
                key={code}
                style={styles.checkRow}
                onPress={() => toggle(code)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
              >
                <View style={[styles.checkbox, checked && styles.checkboxOn]}>
                  {checked && <Feather name="check" size={13} color="#fff" />}
                </View>
                <Text style={styles.sheetRowText}>
                  {CURRENCY_LABELS[code] ?? code}
                </Text>
              </Pressable>
            );
          })}
        {on && <Text style={styles.sheetHint}>{MARGIN_NOTE}</Text>}
        {error && <Text style={styles.error}>{error}</Text>}
        <Button onPress={submit} loading={saving}>
          Save
        </Button>
      </View>
    </SheetModal>
  );
}

export function StoreSettingsScreen() {
  return (
    <PermissionScreenGate anyOf={["stores.read"]} name="Store Settings">
      <StoreSettingsScreenInner />
    </PermissionScreenGate>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 24, paddingBottom: 40 },
  title: {
    fontSize: 28,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: Colors.foreground,
  },
  section: { gap: 4 },
  newStoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 44,
    paddingHorizontal: 8,
  },
  newStoreText: { fontSize: 15, fontWeight: "600", color: Colors.primary },
  pressed: { opacity: 0.6 },
  empty: { fontSize: 15, fontWeight: "500", color: Colors.placeholder },
  thumb: { width: 36, height: 36, borderRadius: 6 },
  locked: { flexDirection: "row", alignItems: "center", gap: 6 },
  lockedText: { fontSize: 15, fontWeight: "500", color: Colors.foreground },
  note: { fontSize: 13, color: Colors.foregroundMuted, marginTop: 4 },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 8,
  },
  sheetBody: { gap: 4 },
  sheetHint: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.foregroundMuted,
  },
  switchLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 8,
  },
  sheetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 50,
  },
  sheetRowText: { fontSize: 15, fontWeight: "500", color: Colors.foreground },
  destructive: { color: Colors.error },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 46,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  error: { fontSize: 13, color: Colors.error, marginVertical: 4 },
});
