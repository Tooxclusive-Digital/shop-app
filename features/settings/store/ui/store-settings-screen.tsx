import { StoreEmailRecipients } from "./store-email-recipients";
import { StoreBookingsSection } from "./store-bookings-section";
import { usePlanFeature } from "@/features/subscriptions/hooks/use-plan-feature";
import { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { SkeletonDetailCard } from "@/shared/ui/skeleton";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Toggle } from "@/shared/ui/toggle";
import { Button } from "@/shared/ui/button";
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

type Form = {
  name: string;
  storeEmail: string;
  defaultLocale: string;
  showConverted: boolean;
  currencies: string[];
  isActive: boolean;
};

function formFromStore(store: StoreDetails): Form {
  const currencies = offeredCurrencies(
    store.defaultCurrency,
    store.supportedCurrencies,
  );
  return {
    name: store.name ?? "",
    storeEmail: store.storeEmail ?? "",
    defaultLocale: store.defaultLocale ?? "en-NG",
    showConverted: currencies.length > 0,
    currencies,
    isActive: !!store.isActive,
  };
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

/**
 * Settings for the store picked in the store switcher, mirroring admin's
 * Store settings page: name and email, the currency (locked: prices are
 * saved in it), locale, the currencies shoppers can see and pay in through
 * SalesCenta, the store image, and whether the storefront is online.
 *
 * Resolves the store before the form mounts, so the form's state starts
 * from the store rather than being synced into it by an effect (as in
 * bank-account-form-screen). Keyed by store, so switching stores remounts.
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
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        {/* New store sits here, as on admin's Store settings (#103). */}
        <WashHeader
          title="Store Settings"
          right={
            canCreate ? (
              <Pressable
                style={({ pressed }) => [
                  styles.newStoreBtn,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() =>
                  router.push("/(screens)/settings/new-store" as any)
                }
              >
                <Feather name="plus" size={14} color={Colors.primary} />
                <Text style={styles.newStoreText}>New store</Text>
              </Pressable>
            ) : undefined
          }
        />
        {isLoading || !store ? (
          <KeyboardAwareScrollView contentContainerStyle={styles.content}>
            <SkeletonDetailCard rows={2} />
            <SkeletonDetailCard rows={3} />
            <SkeletonDetailCard rows={2} />
          </KeyboardAwareScrollView>
        ) : (
          <StoreSettingsForm key={store.id} store={store} canEdit={canEdit} />
        )}
      </View>
    </SafeAreaView>
  );
}

function StoreSettingsForm({
  store,
  canEdit,
}: {
  store: StoreDetails;
  canEdit: boolean;
}) {
  const update = useUpdateStore(store.id);
  const { hasAccess: hasBookingsFeature } = usePlanFeature("bookings");

  const [form, setForm] = useState<Form>(() => formFromStore(store));
  const [image, setImage] = useState<{
    preview: string | null;
    base64: string | null;
    removed: boolean;
  }>(() => ({ preview: store.imageUrl ?? null, base64: null, removed: false }));
  const [localeOpen, setLocaleOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // What's saved, from the latest copy of the store: after a save the
  // refetched store matches the form again, so it reads as not dirty.
  const initial = useMemo(() => formFromStore(store), [store]);
  const dirty =
    JSON.stringify(form) !== JSON.stringify(initial) ||
    !!image.base64 ||
    image.removed;

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
    setError(null);
  };

  const toggleCurrency = (code: string) => {
    set(
      "currencies",
      form.currencies.includes(code)
        ? form.currencies.filter((c) => c !== code)
        : [...form.currencies, code],
    );
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.85,
      base64: true,
    });
    const asset = result.canceled ? null : result.assets?.[0];
    if (!asset?.base64) return;
    const dataUri = `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}`;
    setImage({ preview: asset.uri, base64: dataUri, removed: false });
    setSaved(false);
  };

  const removeImage = () => {
    setImage({ preview: null, base64: null, removed: true });
    setSaved(false);
  };

  const save = async () => {
    if (!form.name.trim()) return setError("Enter a store name");
    if (!/^\S+@\S+\.\S+$/.test(form.storeEmail.trim())) {
      return setError("Enter a valid store email");
    }
    if (form.showConverted && form.currencies.length === 0) {
      return setError("Choose at least one currency, or turn this off.");
    }

    const payload: UpdateStorePayload = {
      name: form.name.trim(),
      storeEmail: form.storeEmail.trim(),
      defaultLocale: form.defaultLocale,
      isActive: form.isActive,
      // Off saves an empty list. The currency itself is never sent: prices
      // are saved in it, and the backend refuses a change.
      supportedCurrencies: form.showConverted ? form.currencies : [],
      ...(image.base64 ? { base64Image: image.base64 } : {}),
      ...(image.removed ? { removeImage: true } : {}),
    };

    try {
      await update.mutateAsync(payload);
      // The image is saved now; keep showing it, but it's no longer a change.
      setImage((i) => ({ ...i, base64: null, removed: false }));
      setSaved(true);
    } catch (e) {
      setError(getApiErrorMessage(e) ?? "Could not save — please try again.");
    }
  };

  const own = (store.defaultCurrency ?? "NGN").toUpperCase();
  const example = own === "GBP" ? "$24.99" : "£24.99";
  const localeLabel =
    LOCALE_OPTIONS.find((o) => o.value === form.defaultLocale)?.label ??
    form.defaultLocale;

  return (
    <>
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Section title="Store details">
          <View style={styles.field}>
            <Text style={styles.label}>Store name</Text>
            <TextInput
              value={form.name}
              onChangeText={(t) => set("name", t)}
              editable={canEdit}
              placeholder="My Store"
              placeholderTextColor={Colors.placeholder}
              style={styles.input}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Store email</Text>
            <TextInput
              value={form.storeEmail}
              onChangeText={(t) => set("storeEmail", t)}
              editable={canEdit}
              placeholder="store@example.com"
              placeholderTextColor={Colors.placeholder}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
          </View>
        </Section>

        {/* Saves on its own, as admin #105: not part of the form's Save. */}
        <StoreEmailRecipients
          storeId={store.id}
          storeEmail={store.storeEmail ?? ""}
          canEdit={canEdit}
        />

        <Section title="Currency and language">
          <View style={styles.field}>
            <Text style={styles.label}>Default currency</Text>
            <View style={[styles.input, styles.readOnly]}>
              <Text style={styles.readOnlyText}>
                {CURRENCY_LABELS[own] ?? own}
              </Text>
              <Feather name="lock" size={15} color={Colors.placeholder} />
            </View>
            <Text style={styles.hint}>
              Your prices are saved in this currency, so it can&apos;t be
              changed.
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Default locale</Text>
            <Pressable
              style={styles.select}
              onPress={() => canEdit && setLocaleOpen(true)}
            >
              <Text style={styles.selectValue}>{localeLabel}</Text>
              <Feather
                name="chevron-down"
                size={16}
                color={Colors.placeholder}
              />
            </Pressable>
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.switchLabel}>
                Show prices in visitors&apos; currencies
              </Text>
              <Text style={styles.hint}>
                Shoppers abroad see and pay in their currency, such as {example}
                , through SalesCenta. You&apos;re paid your {own} price.
              </Text>
            </View>
            <Toggle
              value={form.showConverted}
              onValueChange={(v) => set("showConverted", v)}
              disabled={!canEdit}
            />
          </View>

          {form.showConverted && (
            <View style={styles.currencyList}>
              {DISPLAY_CURRENCIES.filter((c) => c !== own).map((code) => {
                const checked = form.currencies.includes(code);
                return (
                  <Pressable
                    key={code}
                    style={styles.checkRow}
                    onPress={() => canEdit && toggleCurrency(code)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked }}
                  >
                    <View
                      style={[styles.checkbox, checked && styles.checkboxOn]}
                    >
                      {checked && (
                        <Feather name="check" size={13} color="#fff" />
                      )}
                    </View>
                    <Text style={styles.checkLabel}>
                      {CURRENCY_LABELS[code] ?? code}
                    </Text>
                  </Pressable>
                );
              })}
              <Text style={styles.hint}>{MARGIN_NOTE}</Text>
            </View>
          )}
        </Section>

        {/* Bookings are per store (admin #106), when the plan has them. */}
        {hasBookingsFeature && (
          <StoreBookingsSection storeId={store.id} canEdit={canEdit} />
        )}

        <Section title="Store image">
          <View style={styles.imageRow}>
            <View style={styles.imageTile}>
              {image.preview ? (
                <Image
                  source={{ uri: image.preview }}
                  style={styles.image}
                  resizeMode="contain"
                />
              ) : (
                <Feather name="image" size={22} color={Colors.placeholder} />
              )}
            </View>
            <View style={styles.imageActions}>
              <Button
                variant="outline"
                size="sm"
                fullWidth={false}
                onPress={pickImage}
                disabled={!canEdit}
              >
                {image.preview ? "Change image" : "Add image"}
              </Button>
              {image.preview ? (
                <Pressable onPress={removeImage} disabled={!canEdit}>
                  <Text style={styles.removeText}>Remove image</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </Section>

        <Section title="Status">
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.switchLabel}>Store is active</Text>
              <Text style={styles.hint}>
                Turn this off to take your storefront offline.
              </Text>
            </View>
            <Toggle
              value={form.isActive}
              onValueChange={(v) => set("isActive", v)}
              disabled={!canEdit}
            />
          </View>
        </Section>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {saved && !dirty ? (
          <Text style={styles.saved}>Changes saved</Text>
        ) : null}

        {canEdit ? (
          <Button onPress={save} loading={update.isPending} disabled={!dirty}>
            Save changes
          </Button>
        ) : (
          <Text style={styles.hint}>
            You can view these settings but not change them.
          </Text>
        )}
      </KeyboardAwareScrollView>
      <SheetModal visible={localeOpen} onClose={() => setLocaleOpen(false)}>
        <Text style={styles.sheetTitle}>Default locale</Text>
        {LOCALE_OPTIONS.map((o) => (
          <Pressable
            key={o.value}
            style={styles.sheetRow}
            onPress={() => {
              set("defaultLocale", o.value);
              setLocaleOpen(false);
            }}
          >
            <Text style={styles.sheetRowText}>{o.label}</Text>
            {form.defaultLocale === o.value ? (
              <Feather name="check" size={16} color={Colors.primary} />
            ) : null}
          </Pressable>
        ))}
      </SheetModal>
    </>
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
  content: { padding: 16, gap: 16, paddingBottom: 40 },

  newStoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  newStoreText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 14,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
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
  readOnly: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.muted,
  },
  readOnlyText: { fontSize: 15, color: Colors.foreground },
  hint: { fontSize: 12, color: Colors.placeholder, lineHeight: 17 },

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

  divider: { height: 1, backgroundColor: Colors.borderFaint },

  switchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  switchText: { flex: 1, gap: 3 },
  switchLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },

  currencyList: { gap: 12 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  checkLabel: { fontSize: 14, color: Colors.foreground },

  imageRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  imageTile: {
    width: 72,
    height: 72,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  image: { width: "100%", height: "100%" },
  imageActions: { gap: 10, alignItems: "flex-start" },
  removeText: { fontSize: 13, fontWeight: "600", color: Colors.error },

  error: { fontSize: 13, color: Colors.error },
  saved: { fontSize: 13, color: Colors.success },

  sheetTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 8,
  },
  sheetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  sheetRowText: { fontSize: 15, color: Colors.foreground },
});
