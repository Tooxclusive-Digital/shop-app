import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import type { FieldErrors } from "react-hook-form";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { unregisterPushToken } from "@/shared/hooks/use-push-notifications";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  SetupStoreSchema,
  type SetupStoreFormValues,
} from "../schema/setup-store.schema";
import { normalizeHost, slugify } from "../lib/domain";
import { useCreateStoreWithDomains, useCompleteSetup } from "../hooks/use-setup";
import { useDomainAvailability } from "../hooks/use-domain-availability";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { FormError } from "@/shared/ui/form-error";
import { Colors } from "@/shared/constants/colors";
import { Fonts } from "@/shared/constants/fonts";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { DropdownButton } from "@/shared/ui/dropdown-button";
import { MARKET_COUNTRIES, currencyForCountry } from "@/shared/constants/market-countries";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

const BASE_DOMAIN = "salescenta.com";
const TOTAL_STEPS = 3;

const CURRENCY_META = {
  GBP: { label: "GBP", symbol: "£", flag: "🇬🇧" },
  USD: { label: "USD", symbol: "$", flag: "🇺🇸" },
  CAD: { label: "CAD", symbol: "$", flag: "🇨🇦" },
} as const;
type SupportedCurrency = keyof typeof CURRENCY_META;

const TEAM_SIZE_OPTIONS = [
  { value: "solo", label: "Just me" },
  { value: "2-10", label: "2–10" },
  { value: "11-50", label: "11–50" },
  { value: "51-200", label: "51–200" },
  { value: "200+", label: "200+" },
] as const;

const INDUSTRY_OPTIONS = [
  { value: "fashion", label: "Fashion" },
  { value: "food", label: "Food & Beverage" },
  { value: "beauty", label: "Beauty" },
  { value: "electronics", label: "Electronics" },
  { value: "home", label: "Home & Living" },
  { value: "services", label: "Services" },
  { value: "health", label: "Health & Wellness" },
  { value: "other", label: "Other" },
] as const;

const STEP_TITLES = [
  { title: "Set up your store", sub: "Choose a name and your store URL." },
  {
    title: "Where you sell",
    sub: "Choose your primary market. Add more currencies if you sell internationally.",
  },
  {
    title: "About your business",
    sub: "Help us personalise your experience. All optional.",
  },
];

function StepIndicator({ step }: { step: number }) {
  return (
    <View style={styles.stepRow}>
      {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.stepDot,
            i < step - 1 && styles.stepDotDone,
            i === step - 1 && styles.stepDotActive,
          ]}
        />
      ))}
      <Text style={styles.stepText}>
        Step {step} of {TOTAL_STEPS}
      </Text>
    </View>
  );
}

function Pill({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.pill, selected && styles.pillSelected]}
      onPress={onPress}
    >
      <Text style={[styles.pillText, selected && styles.pillTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function SetupClient() {
  const queryClient = useQueryClient();
  const setOnboardingCompleted = useAuthStore((s) => s.setOnboardingCompleted);
  const email = useAuthStore((s) => s.session?.user.email);
  const signOut = useAuthStore((s) => s.signOut);
  const axios = useAxiosAuth();
  const router = useRouter();
  const createStore = useCreateStoreWithDomains();
  const completeSetup = useCompleteSetup();

  const [step, setStep] = useState(1);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // "Other" is its own choice, with the industry typed underneath. It was
  // the value "other", so the box closed after the first letter typed.
  const [otherIndustry, setOtherIndustry] = useState(false);

  const { control, handleSubmit, trigger, setValue, getValues, formState } =
    useForm<SetupStoreFormValues>({
      resolver: zodResolver(SetupStoreSchema),
      defaultValues: {
        name: "",
        slug: "",
        domain: "",
        defaultCurrency: "NGN",
        supportedCurrencies: [],
        companySize: undefined,
        industry: undefined,
      },
      mode: "onSubmit",
    });

  const watchedName = useWatch({ control, name: "name" });
  const watchedDomain = useWatch({ control, name: "domain" });
  const watchedDefaultCurrency = useWatch({
    control,
    name: "defaultCurrency",
  });
  const { status: domainStatus, recheck: recheckDomain } =
    useDomainAvailability(watchedDomain ?? "");

  useEffect(() => {
    setValue("slug", slugify(watchedName || ""), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [watchedName, setValue]);

  // If the primary market changes to a currency already toggled on as an
  // "additional" one, drop it from that list — it's redundant now.
  useEffect(() => {
    const current = getValues("supportedCurrencies") ?? [];
    if (
      !watchedDefaultCurrency ||
      !current.includes(watchedDefaultCurrency as SupportedCurrency)
    )
      return;
    setValue(
      "supportedCurrencies",
      current.filter((c) => c !== watchedDefaultCurrency),
      { shouldDirty: true },
    );
  }, [watchedDefaultCurrency, getValues, setValue]);

  const next = async () => {
    if (step === 1) {
      const valid = await trigger(["name", "slug", "domain"]);
      if (!valid || domainStatus !== "available") return;
    }
    setStep((s) => s + 1);
  };

  const back = () => setStep((s) => s - 1);

  // Someone signed into the wrong account (one started and never set up,
  // say) had no way off this screen: setup can't be skipped, and on an
  // iPhone the login outlives deleting the app.
  const handleSignOut = () => {
    Alert.alert(
      "Sign out?",
      email ? `You're signed in as ${email}.` : undefined,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign out",
          style: "destructive",
          onPress: async () => {
            await unregisterPushToken(axios);
            await signOut();
            router.replace("/(auth)/welcome");
          },
        },
      ],
    );
  };

  // A field that fails its check on another step would otherwise leave
  // Launch doing nothing: go to that step, where its message shows.
  const onInvalid = (errors: FieldErrors<SetupStoreFormValues>) => {
    if (errors.name || errors.slug || errors.domain) {
      setStep(1);
      return;
    }
    setSubmitError("Something here needs another look.");
  };

  const onSubmit = async (values: SetupStoreFormValues) => {
    setSubmitError(null);

    const domain = normalizeHost(values.domain);

    try {
      const result = await createStore.mutateAsync({
        name: values.name,
        slug: values.slug?.trim() || slugify(values.name),
        defaultCurrency: values.defaultCurrency || "NGN",
        defaultLocale: "en-NG",
        isActive: true,
        domains: [{ domain, isPrimary: true }],
        companySize: values.companySize,
        industry: values.industry?.trim() || (otherIndustry ? "other" : undefined),
        supportedCurrencies: values.supportedCurrencies,
      });

      if (result?.store?.id) {
        await completeSetup.mutateAsync();

        // Block on a real refetch (not just invalidation) so the stores
        // list — and anything derived from it, like StoreScopeProvider's
        // activeStoreId — is already fresh by the time (tabs) mounts.
        // Without this the home screen can render once with the stale
        // pre-setup (empty) store list and never pick up the new store
        // until the next full app reload.
        await queryClient.refetchQueries({ queryKey: ["stores"] });

        // AuthRedirect takes it from here: with setup done it moves the
        // owner off this screen to the tabs.
        await setOnboardingCompleted(true);
      } else {
        setSubmitError("Store created but could not confirm. Please try again.");
      }
    } catch (e: any) {
      setSubmitError(getApiErrorMessage(e) ?? "Could not create store — please try again.");
    }
  };

  const { title, sub } = STEP_TITLES[step - 1];
  const isSubmitting = formState.isSubmitting || createStore.isPending;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
      >
      <KeyboardAwareScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        <StepIndicator step={step} />

        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{sub}</Text>
        </View>

        {step === 1 && (
          <View style={styles.form}>
            <Controller
              control={control}
              name="name"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Store name"
                  placeholder="e.g. Ivory Lane"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={
                    formState.errors.name?.message ??
                    formState.errors.slug?.message
                  }
                />
              )}
            />

            <Controller
              control={control}
              name="domain"
              render={({ field: { onChange, onBlur, value } }) => {
                const full = value ?? "";
                const suffix = `.${BASE_DOMAIN}`;
                const subdomain = full.endsWith(suffix)
                  ? full.slice(0, -suffix.length)
                  : full;

                const setFullHost = (raw: string) => {
                  const sub = slugify(raw);
                  onChange(sub ? `${sub}${suffix}` : "");
                };

                return (
                  <View>
                    <Text style={styles.label}>Store URL</Text>
                    <View style={styles.domainRow}>
                      <View style={styles.domainInputWrap}>
                        <Input
                          placeholder="yourstore"
                          value={subdomain}
                          onChangeText={setFullHost}
                          onBlur={() => {
                            onBlur();
                            const normalized = normalizeHost(
                              getValues("domain") ?? "",
                            );
                            setValue("domain", normalized, {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                          }}
                        />
                      </View>
                      <View style={styles.domainSuffix}>
                        <Text style={styles.domainSuffixText}>
                          .{BASE_DOMAIN}
                        </Text>
                      </View>
                    </View>

                    {!!value && (
                      <View style={styles.domainStatusRow}>
                        {domainStatus === "checking" && (
                          <Text style={styles.domainStatusMuted}>
                            Checking availability…
                          </Text>
                        )}
                        {domainStatus === "available" && (
                          <Text style={styles.domainStatusOk}>
                            {value} is available
                          </Text>
                        )}
                        {domainStatus === "taken" && (
                          <Text style={styles.domainStatusError}>
                            {value} is already taken
                          </Text>
                        )}
                        {domainStatus === "error" && (
                          <Text style={styles.domainStatusError}>
                            {
                              "We couldn't check this address. Check your connection and try again."
                            }
                          </Text>
                        )}
                      </View>
                    )}
                    {!!formState.errors.domain && (
                      <FormError message={formState.errors.domain.message!} />
                    )}
                  </View>
                );
              }}
            />

            <Button
              onPress={domainStatus === "error" ? recheckDomain : next}
              disabled={domainStatus === "checking" || domainStatus === "taken"}
            >
              {domainStatus === "checking"
                ? "Checking…"
                : domainStatus === "error"
                  ? "Check again"
                  : "Continue"}
            </Button>
          </View>
        )}

        {step === 2 && (
          <View style={styles.form}>
            <Controller
              control={control}
              name="defaultCurrency"
              render={({ field: { onChange, value } }) => {
                const selectedCountry =
                  MARKET_COUNTRIES.find((c) => c.currency === value)?.value ??
                  "Nigeria";
                return (
                  <View>
                    <Text style={styles.label}>Primary market</Text>
                    <DropdownButton
                      label="Select a country"
                      value={selectedCountry}
                      options={MARKET_COUNTRIES.map((c) => ({
                        label: c.label,
                        value: c.value,
                      }))}
                      onChange={(country) =>
                        onChange(currencyForCountry(country))
                      }
                    />
                    <Text style={styles.helperText}>
                      {value
                        ? `Your store's prices will be shown in ${value}.`
                        : "This sets the currency your store's prices are shown in."}
                    </Text>
                  </View>
                );
              }}
            />

            <Controller
              control={control}
              name="supportedCurrencies"
              render={({ field: { onChange, value } }) => {
                const current = (value ?? []).filter(
                  (c) => c !== watchedDefaultCurrency,
                );
                const toggle = (code: SupportedCurrency) => {
                  const next = current.includes(code)
                    ? current.filter((c) => c !== code)
                    : [...current, code];
                  onChange(next);
                };
                // Don't offer the primary market's own currency as an
                // "additional" one — redundant (e.g. picking UK as primary
                // already means GBP).
                const options = (
                  Object.keys(CURRENCY_META) as SupportedCurrency[]
                ).filter((code) => code !== watchedDefaultCurrency);
                return (
                  <View>
                    <Text style={styles.label}>Additional currencies</Text>
                    <Text style={styles.helperText}>
                      Optional — for display or international sales.
                    </Text>
                    <View style={styles.currencyGrid}>
                      {options.map(
                        (code) => {
                          const meta = CURRENCY_META[code];
                          const selected = current.includes(code);
                          return (
                            <Pressable
                              key={code}
                              style={[
                                styles.currencyCard,
                                selected && styles.currencyCardSelected,
                              ]}
                              onPress={() => toggle(code)}
                            >
                              <Text style={styles.currencyFlag}>
                                {meta.flag}
                              </Text>
                              <Text style={styles.currencyLabel}>
                                {meta.label}
                              </Text>
                              <Text style={styles.currencySymbol}>
                                {meta.symbol}
                              </Text>
                              {selected && (
                                <View style={styles.currencyCheck}>
                                  <Feather name="check"
                                    size={12}
                                    color="#fff"
                                  />
                                </View>
                              )}
                            </Pressable>
                          );
                        },
                      )}
                    </View>
                  </View>
                );
              }}
            />

            <View style={styles.stageActions}>
              <Button variant="outline" onPress={back} style={styles.backStageBtn}>
                Back
              </Button>
              <Button onPress={next} style={styles.submitBtn}>
                Continue
              </Button>
            </View>
          </View>
        )}

        {step === 3 && (
          <View style={styles.form}>
            <Controller
              control={control}
              name="companySize"
              render={({ field: { onChange, value } }) => (
                <View>
                  <Text style={styles.label}>Team size</Text>
                  <View style={styles.pillRow}>
                    {TEAM_SIZE_OPTIONS.map((opt) => (
                      <Pill
                        key={opt.value}
                        label={opt.label}
                        selected={value === opt.value}
                        onPress={() =>
                          onChange(value === opt.value ? undefined : opt.value)
                        }
                      />
                    ))}
                  </View>
                </View>
              )}
            />

            <Controller
              control={control}
              name="industry"
              render={({ field: { onChange, value } }) => (
                <View>
                  <Text style={styles.label}>Industry</Text>
                  <View style={styles.pillRow}>
                    {INDUSTRY_OPTIONS.map((opt) => {
                      const isOther = opt.value === "other";
                      const selected = isOther
                        ? otherIndustry
                        : !otherIndustry && value === opt.value;
                      return (
                        <Pill
                          key={opt.value}
                          label={opt.label}
                          selected={selected}
                          onPress={() => {
                            setOtherIndustry(isOther && !selected);
                            onChange(selected || isOther ? undefined : opt.value);
                          }}
                        />
                      );
                    })}
                  </View>
                </View>
              )}
            />

            {otherIndustry && (
              <Controller
                control={control}
                name="industry"
                render={({ field: { onChange, value } }) => (
                  <Input
                    placeholder="Type your industry…"
                    value={value ?? ""}
                    onChangeText={onChange}
                  />
                )}
              />
            )}

            {!!submitError && <FormError message={submitError} />}

            <View style={styles.stageActions}>
              <Button variant="outline" onPress={back} style={styles.backStageBtn}>
                Back
              </Button>
              <Button
                onPress={handleSubmit(onSubmit, onInvalid)}
                disabled={isSubmitting}
                style={styles.submitBtn}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  "Launch my store"
                )}
              </Button>
            </View>
          </View>
        )}

        <View style={styles.account}>
          {!!email && (
            <Text style={styles.accountText} numberOfLines={1}>
              Signed in as {email}
            </Text>
          )}
          <Pressable onPress={handleSignOut} hitSlop={8}>
            <Text style={styles.accountLink}>Not you? Sign out</Text>
          </Pressable>
        </View>
      </KeyboardAwareScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f9f9fb" },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 24,
  },
  stepDot: {
    width: 16,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  stepDotDone: { backgroundColor: Colors.primary, width: 24 },
  stepDotActive: { backgroundColor: Colors.primary, width: 32 },
  stepText: {
    marginLeft: 4,
    fontSize: 12,
    color: Colors.foregroundMuted,
  },
  header: { marginBottom: 24, gap: 4 },
  title: {
    fontSize: 22,
    fontFamily: Fonts.bold,
    color: "#1a1a2e",
  },
  subtitle: {
    fontSize: 14,
    fontFamily: Fonts.regular,
    color: "#8888a0",
  },
  form: { gap: 20 },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 6,
  },
  domainRow: {
    flexDirection: "row",
    alignItems: "stretch",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    overflow: "hidden",
  },
  domainInputWrap: { flex: 1 },
  domainSuffix: {
    justifyContent: "center",
    paddingHorizontal: 12,
    backgroundColor: Colors.background,
    borderLeftWidth: 1,
    borderLeftColor: Colors.border,
  },
  domainSuffixText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  domainStatusRow: { marginTop: 6 },
  domainStatusMuted: { fontSize: 12, color: Colors.foregroundMuted },
  domainStatusOk: { fontSize: 12, color: "#16a34a", fontWeight: "600" },
  domainStatusError: { fontSize: 12, color: Colors.error, fontWeight: "600" },
  helperText: {
    fontSize: 12,
    color: Colors.foregroundMuted,
    marginTop: 4,
  },
  currencyGrid: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  currencyCard: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingVertical: 14,
  },
  currencyCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryMuted,
  },
  currencyFlag: { fontSize: 22 },
  currencyLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  currencySymbol: { fontSize: 11, color: Colors.foregroundMuted },
  currencyCheck: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pillSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  pillText: { fontSize: 14, color: Colors.foreground },
  pillTextSelected: { color: "#fff", fontWeight: "600" },
  stageActions: {
    flexDirection: "row",
    gap: 12,
  },
  backStageBtn: { flex: 1 },
  submitBtn: { flex: 2 },
  account: {
    marginTop: "auto",
    paddingTop: 32,
    alignItems: "center",
    gap: 4,
  },
  accountText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.foregroundMuted,
  },
  accountLink: {
    fontFamily: Fonts.semiBold,
    fontWeight: "600",
    fontSize: 13,
    color: Colors.primary,
  },
});
