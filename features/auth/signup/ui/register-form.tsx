import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Linking,
  KeyboardAvoidingView,
  Platform,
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
import { Fonts } from "@/shared/constants/fonts";
import { Colors } from "@/shared/constants/colors";

type RegisterFormValues = z.infer<typeof RegisterSchema>;

export default function RegisterForm() {
  const router = useRouter();
  const { register, error, loading } = useRegister();
  const [stage, setStage] = useState<0 | 1>(0);

  const {
    control,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      companyName: "",
      password: "",
      passwordConfirmation: "",
      terms: true,
      allowMarketingEmails: true,
    },
  });

  const handleNext = async () => {
    const valid = await trigger([
      "firstName",
      "lastName",
      "email",
      "companyName",
      "terms",
    ]);
    if (valid) setStage(1);
  };

  const onSubmit = async (values: RegisterFormValues) => {
    await register(values);
  };

  return (
    <KeyboardAvoidingView
      style={styles.scroll}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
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
              name="chevron-left"
              size={20}
              color={Colors.foregroundMuted}
            />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
        )}

        <View style={styles.header}>
          <Text style={styles.title}>Create your account</Text>
          <Text style={styles.subtitle}>
            {stage === 0
              ? "Start your free trial. No credit card required."
              : "Choose a secure password for your account."}
          </Text>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: stage === 0 ? "50%" : "100%" },
            ]}
          />
        </View>

        {stage === 0 ? (
          <View style={styles.form}>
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
            {errors.terms && <FormError message={errors.terms.message!} />}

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

            <Button onPress={handleNext}>Next</Button>
          </View>
        ) : (
          <View style={styles.form}>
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

            <Controller
              control={control}
              name="passwordConfirmation"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Confirm Password"
                  required
                  leftIcon="lock"
                  placeholder="••••••••"
                  isPassword
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.passwordConfirmation?.message}
                />
              )}
            />

            {error && <FormError message={error} />}

            <View style={styles.stageActions}>
              <Button
                variant="outline"
                onPress={() => setStage(0)}
                style={styles.backStageBtn}
              >
                Back
              </Button>
              <Button
                onPress={handleSubmit(onSubmit)}
                loading={loading}
                style={styles.submitBtn}
              >
                Start free trial
              </Button>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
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
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
    overflow: "hidden",
    marginBottom: 24,
  },
  progressFill: {
    height: "100%",
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  form: {
    gap: 16,
  },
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
  stageActions: {
    flexDirection: "row",
    gap: 12,
  },
  backStageBtn: { flex: 1 },
  submitBtn: { flex: 2 },
});
