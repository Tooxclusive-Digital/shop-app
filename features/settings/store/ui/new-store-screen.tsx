import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { RequiredMark } from "@/shared/ui/required-mark";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Button } from "@/shared/ui/button";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { CURRENCY_LABELS } from "../config/store-settings.config";

const STORE_ROOT_DOMAIN = "salescenta.com";

const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** A store address's own part: lowercase letters, numbers and hyphens. */
const toSubdomain = (raw: string) =>
  raw
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 63);

function NewStoreScreenInner() {
  const contentWidth = useContentWidth();
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { setActiveStoreId } = useStoreScope();

  const [takesBookings, setTakesBookings] = useState(false);
  const [name, setName] = useState("");
  const [storeEmail, setStoreEmail] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [subdomainEdited, setSubdomainEdited] = useState(false);
  const [currency, setCurrency] = useState("NGN");
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await axios.post("/api/stores", payload);
      return res.data?.data ?? res.data;
    },
  });

  // The address follows the name until the merchant types their own.
  const changeName = (v: string) => {
    setName(v);
    setError(null);
    if (!subdomainEdited) setSubdomain(toSubdomain(slugify(v)));
  };

  const handleCreate = async () => {
    if (!name.trim()) return setError("Enter the store's name");
    if (!/^\S+@\S+\.\S+$/.test(storeEmail.trim())) {
      return setError("Enter a valid store email");
    }
    // Without an address the store has no website to build or share.
    const sub = subdomain.replace(/-+$/, "");
    if (sub.length < 3) {
      return setError("Choose an address of at least 3 letters or numbers");
    }
    setError(null);
    try {
      const created = await create.mutateAsync({
        name: name.trim(),
        slug: slugify(name),
        storeEmail: storeEmail.trim(),
        domain: `${sub}.${STORE_ROOT_DOMAIN}`,
        defaultCurrency: currency,
        isActive: true,
        supportedCurrencies: [],
        ...(takesBookings ? { takesBookings: true } : {}),
      });
      const id: string | undefined = created?.id;
      if (!id) return;
      // The switcher needs the new store in its list before it can be
      // the active one, or the scope falls back to the first store.
      await qc.refetchQueries({ queryKey: ["stores"] });
      await setActiveStoreId(id);
      router.replace("/(screens)/settings/store" as any);
    } catch (e: any) {
      // The plan's store limit comes back as a 403 with its own wording.
      if (e?.response?.status === 403) {
        Alert.alert(
          "Upgrade required",
          getApiErrorMessage(e) ?? "Your plan doesn't include another store.",
        );
        return;
      }
      setError(getApiErrorMessage(e) ?? "Could not create the store.");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.column, contentWidth]}>
        <WashHeader title="New store" onBack={() => router.back()} />
        <KeyboardAwareScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.intro}>
            A separate store with its own website, orders and customers.
          </Text>

          {/* Asked first: the answer shapes the whole store (Bookings in
              its menu, a booking theme for its site), as admin #103. */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>What&apos;s this store for?</Text>
            {[
              {
                value: false,
                icon: "shopping-bag" as const,
                title: "Selling products",
                body: "A shop with stock, orders and delivery.",
              },
              {
                value: true,
                icon: "calendar" as const,
                title: "Taking bookings",
                body: "Appointments for services, like a salon or studio. It can sell products too.",
              },
            ].map((choice) => {
              const selected = takesBookings === choice.value;
              return (
                <Pressable
                  key={choice.title}
                  style={[styles.choice, selected && styles.choiceSelected]}
                  onPress={() => setTakesBookings(choice.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <Feather
                    name={choice.icon}
                    size={18}
                    color={selected ? Colors.primary : Colors.foregroundMuted}
                  />
                  <View style={styles.choiceText}>
                    <Text style={styles.choiceTitle}>{choice.title}</Text>
                    <Text style={styles.choiceBody}>{choice.body}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.card}>
            <View style={styles.field}>
              <Text style={styles.label}>
                Store name<RequiredMark />
              </Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={changeName}
                placeholder="My Store"
                placeholderTextColor={Colors.placeholder}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Store email<RequiredMark />
              </Text>
              <TextInput
                style={styles.input}
                value={storeEmail}
                onChangeText={(t) => {
                  setStoreEmail(t);
                  setError(null);
                }}
                placeholder="store@example.com"
                placeholderTextColor={Colors.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Store URL<RequiredMark />
              </Text>
              <View style={styles.urlBox}>
                <TextInput
                  style={styles.urlInput}
                  value={subdomain}
                  onChangeText={(t) => {
                    setSubdomainEdited(true);
                    setSubdomain(toSubdomain(t));
                    setError(null);
                  }}
                  placeholder="yourstore"
                  placeholderTextColor={Colors.placeholder}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Text style={styles.urlSuffix}>.{STORE_ROOT_DOMAIN}</Text>
              </View>
              <Text style={styles.hint}>
                Where shoppers find this store. You can connect your own domain
                later.
              </Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Default currency<RequiredMark />
              </Text>
              <Pressable
                style={styles.select}
                onPress={() => setCurrencyOpen(true)}
              >
                <Text style={styles.selectText}>
                  {CURRENCY_LABELS[currency] ?? currency}
                </Text>
                <Feather
                  name="chevron-down"
                  size={16}
                  color={Colors.placeholder}
                />
              </Pressable>
              <Text style={styles.hint}>
                Prices are saved in it, so it can&apos;t be changed later.
                Currencies shoppers can see are set in Store settings.
              </Text>
            </View>
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

          <Button onPress={handleCreate} loading={create.isPending}>
            Create store
          </Button>
        </KeyboardAwareScrollView>
      </View>

      {currencyOpen && (
        <SheetModal visible onClose={() => setCurrencyOpen(false)} showHandle>
          <Text style={styles.sheetTitle}>Default currency</Text>
          {Object.entries(CURRENCY_LABELS).map(([code, label]) => (
            <Pressable
              key={code}
              style={styles.option}
              onPress={() => {
                setCurrency(code);
                setCurrencyOpen(false);
              }}
            >
              <Text style={styles.optionText}>{label}</Text>
              {code === currency && (
                <Feather name="check" size={16} color={Colors.primary} />
              )}
            </Pressable>
          ))}
        </SheetModal>
      )}
    </SafeAreaView>
  );
}

/**
 * A new store for an existing account, as admin's New store page (#103,
 * backend #139): it gets its store URL, a warehouse and a draft site.
 * Until now the app could only make the first store, during setup.
 */
export function NewStoreScreen() {
  return (
    <PermissionScreenGate anyOf={["stores.create"]} name="New store">
      <NewStoreScreenInner />
    </PermissionScreenGate>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  intro: { fontSize: 14, color: Colors.foregroundMuted },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 14,
  },
  cardTitle: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  choice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  choiceSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  choiceText: { flex: 1, gap: 2 },
  choiceTitle: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  choiceBody: { fontSize: 12, color: Colors.foregroundMuted },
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
  urlBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  urlInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    color: Colors.foreground,
    padding: 0,
  },
  urlSuffix: { fontSize: 15, color: Colors.placeholder },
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
  },
  selectText: { fontSize: 15, color: Colors.foreground },
  error: { fontSize: 13, color: Colors.error },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 8,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  optionText: { fontSize: 15, color: Colors.foreground },
});
