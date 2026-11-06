import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Linking,
} from "react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { RegisterSchema } from "../model/register.schema";
import { useRegister } from "../model/use-register";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { FormError } from "@/shared/ui/form-error";
import { DropdownButton } from "@/shared/ui/dropdown-button";
import { RequiredMark } from "@/shared/ui/required-mark";
import { MARKET_COUNTRIES } from "@/shared/constants/market-countries";
import { Fonts } from "@/shared/constants/fonts";
import { Colors } from "@/shared/constants/colors";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type RegisterFormValues = z.infer<typeof RegisterSchema>;

/**
 * Mirrors the backend's COMPANY_USE_CASES. Labels kept short — they sit
 * in a dropdown trigger, and the value strings are what the API expects.
 */
const USE_CASES = [
  { value: "online-store", label: "Online store" },
  { value: "booking", label: "Bookings" },
  { value: "catalog", label: "Catalogue" },
  { value: "subscriptions", label: "Subscriptions" },
] as const;

export default function RegisterForm() {
  const router = useRouter();
  const { register, error, loading } = useRegister();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      companyName: "",
      country: "Nigeria",
      password: "",
      terms: true,
      allowMarketingEmails: true,
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    await register(values);
  };

  return (
    <KeyboardAvoidingView
      style={styles.scroll}
      behavior="padding"
    >
      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.inner}>
        {router.canGoBack() && (
          <Pressable
            style={styles.backBtn}
            onPress={() => router.back()}
            hitSlop={8}
          >
            <Feather
              name="arrow-left"
              size={20}
              color={Colors.foregroundMuted}
            />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
        )}

        <View style={styles.header}>
          <Text style={styles.title}>Create your account</Text>
          <Text style={styles.subtitle}>
            Start your free trial. No credit card required.
          </Text>
        </View>

        <View style={styles.form}>
            {/* Paired: both are short, and a full-width row each pushed
                the rest of a now-single-stage form below the fold. */}
            <View style={styles.row}>
              <View style={styles.rowItem}>
                <Controller
                  control={control}
                  name="firstName"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      label="First Name"
                      required
                      placeholder="Jane"
                      autoCapitalize="words"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      error={errors.firstName?.message}
                    />
                  )}
                />
              </View>
              <View style={styles.rowItem}>
                <Controller
                  control={control}
                  name="lastName"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      label="Last Name"
                      required
                      placeholder="Doe"
                      autoCapitalize="words"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      error={errors.lastName?.message}
                    />
                  )}
                />
              </View>
            </View>

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Email Address"
                  required
                  leftIcon="mail"
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.email?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="companyName"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Company Name"
                  required
                  placeholder="Your business name"
                  autoCapitalize="words"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.companyName?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Password"
                  required
                  leftIcon="lock"
                  placeholder="••••••••"
                  isPassword
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.password?.message}
                />
              )}
            />

            {/* Paired: two dropdowns of similar weight, and neither
                label needs a full row. */}
            <View style={styles.row}>
              <View style={styles.rowItem}>
                <Controller
                  control={control}
                  name="country"
                  render={({ field: { onChange, value } }) => (
                    <View>
                      <Text style={styles.fieldLabel}>
                        Country<RequiredMark />
                      </Text>
                      <DropdownButton
                        label="Select a country"
                        value={value}
                        options={MARKET_COUNTRIES.map((c) => ({
                          label: c.label,
                          value: c.value,
                        }))}
                        onChange={onChange}
                      />
                      {!!errors.country && (
                        <FormError message={errors.country.message!} />
                      )}
                    </View>
                  )}
                />
              </View>
              <View style={styles.rowItem}>
                {/* Required: a 'booking' answer grants the bookings
                    entitlement, which is what surfaces the Calendar and
                    Services tabs. A skipped answer would leave a services
                    merchant without the feature they signed up for. */}
                <Controller
                  control={control}
                  name="useCase"
                  render={({ field: { onChange, value } }) => (
                    <View>
                      <Text style={styles.fieldLabel}>
                        What will you use this for?<RequiredMark />
                      </Text>
                      <DropdownButton
                        label="Choose one"
                        value={value ?? ""}
                        options={USE_CASES.map((u) => ({
                          label: u.label,
                          value: u.value,
                        }))}
                        onChange={onChange}
                      />
                      {!!errors.useCase && (
                        <FormError message={errors.useCase.message!} />
                      )}
                    </View>
                  )}
                />
              </View>
            </View>

            <Controller
              control={control}
              name="terms"
              render={({ field: { onChange, value } }) => (
                <Pressable
                  style={styles.checkRow}
                  onPress={() => onChange(!value)}
                  hitSlop={8}
                >
                  <View style={[styles.checkbox, value && styles.checkboxChecked]}>
                    {value && (
                      <Feather name="check" size={14} color="#fff" />
                    )}
                  </View>
                  <Text style={styles.checkText}>
                    I accept the{" "}
                    <Text
                      style={styles.checkLink}
                      onPress={() =>
                        Linking.openURL("https://www.salescenta.com/terms")
                      }
                    >
                      Terms
                    </Text>{" "}
                    and{" "}
                    <Text
                      style={styles.checkLink}
                      onPress={() =>
                        Linking.openURL("https://www.salescenta.com/privacy")
                      }
                    >
                      Privacy Policy
                    </Text>
                  </Text>
                </Pressable>
              )}
            />
            {!!errors.terms && <FormError message={errors.terms.message!} />}

            <Controller
              control={control}
              name="allowMarketingEmails"
              render={({ field: { onChange, value } }) => (
                <Pressable
                  style={styles.checkRow}
                  onPress={() => onChange(!value)}
                  hitSlop={8}
                >
                  <View style={[styles.checkbox, value && styles.checkboxChecked]}>
                    {value && (
                      <Feather name="check" size={14} color="#fff" />
                    )}
                  </View>
                  <Text style={styles.checkText}>
                    Send me product updates and occasional marketing emails
                  </Text>
                </Pressable>
              )}
            />

            {error && <FormError message={error} />}

            <Button
              onPress={handleSubmit(onSubmit)}
              loading={loading}
              style={styles.submitBtn}
            >
              Start free trial
            </Button>
          </View>
      </View>
    </KeyboardAwareScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 40,
  },
  inner: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 12,
  },
  backText: {
    fontSize: 15,
    color: Colors.foregroundMuted,
  },
  header: {
    alignItems: "center",
    marginTop: 16,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontFamily: Fonts.bold,
    color: "#1a1a2e",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: Fonts.regular,
    color: "#8888a0",
    textAlign: "center",
  },
  form: {
    gap: 16,
  },
  row: { flexDirection: "row", gap: 12 },
  rowItem: { flex: 1 },
  checkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkText: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.regular,
    color: "#4a4a5e",
    lineHeight: 18,
  },
  checkLink: {
    color: Colors.primary,
    textDecorationLine: "underline",
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: Colors.foreground,
    marginBottom: 6,
  },
  submitBtn: { marginTop: 4 },
});
