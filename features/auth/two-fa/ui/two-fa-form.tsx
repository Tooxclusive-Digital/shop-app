import {
  View,
  Text,
  TextInput,
  StyleSheet,
} from "react-native";
import { useForm, Controller } from "react-hook-form";
import { useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useTwoFa } from "../hooks/use-two-fa";
import { Button } from "@/shared/ui/button";
import { FormError } from "@/shared/ui/form-error";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

export default function TwoFaForm() {
  const { token, email } = useLocalSearchParams<{
    token: string;
    email: string;
  }>();

  const {
    verifyError,
    resendError,
    resendVisible,
    isResending,
    isVerifying,
    verifyCode,
    resendCode,
  } = useTwoFa(token ?? null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<{ code: string }>({
    defaultValues: { code: "" },
  });

  const onSubmit = async (values: { code: string }) => {
    await verifyCode(values.code);
  };

  return (
    <View style={styles.root}>
      <HeaderWash />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior="padding"
      >
      <KeyboardAwareScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <View style={styles.card}>
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.iconBox}>
                <Feather
                  name="shield"
                  size={28}
                  color={Colors.primary}
                />
              </View>
              <Text style={styles.title}>Hold up.</Text>
              <Text style={styles.subtitle}>
                Protecting your account is our top priority. Enter the
                authentication code sent to:
              </Text>
              <Text style={styles.email}>{email}</Text>
            </View>

            {/* Code input */}
            <View style={styles.form}>
              <Controller
                control={control}
                name="code"
                rules={{
                  required: "Code is required",
                  minLength: { value: 6, message: "Code must be 6 digits" },
                  maxLength: { value: 6, message: "Code must be 6 digits" },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <View
                    style={[
                      styles.inputRow,
                      !!errors.code && styles.inputError,
                    ]}
                  >
                    <Feather
                      name="key"
                      size={18}
                      color={Colors.foregroundMuted}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter 6-digit code"
                      placeholderTextColor={Colors.foregroundMuted}
                      keyboardType="number-pad"
                      maxLength={6}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                    />
                  </View>
                )}
              />
              {!!errors.code && (
                <Text style={styles.fieldError}>{errors.code.message}</Text>
              )}

              {!!verifyError && <FormError message={verifyError} />}

              <Button onPress={handleSubmit(onSubmit)} loading={isVerifying}>
                Verify Code
              </Button>
            </View>

            {/* Divider */}
            <View style={styles.divider} />

            {/* Resend */}
            <View style={styles.resendSection}>
              <Text style={styles.resendHint}>
                It may take a few minutes to receive your code.
              </Text>

              {resendVisible ? (
                <View style={styles.successBox}>
                  <Feather
                    name="check-circle"
                    size={16}
                    color={Colors.success}
                  />
                  <Text style={styles.successText}>
                    Code resent successfully.
                  </Text>
                </View>
              ) : (
                <Button
                  variant="ghost"
                  onPress={resendCode}
                  loading={isResending}
                  fullWidth={false}
                >
                  Send me a new code
                </Button>
              )}

              {!!resendError && <FormError message={resendError} />}
            </View>
          </View>
        </View>
      </KeyboardAwareScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  keyboardView: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.foregroundMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  email: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginTop: 4,
  },
  form: {
    gap: 12,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 56,
    gap: 8,
  },
  inputError: {
    borderColor: Colors.error,
  },
  input: {
    flex: 1,
    fontSize: 22,
    color: Colors.foreground,
    letterSpacing: 8,
    fontWeight: "600",
  },
  fieldError: {
    fontSize: 12,
    color: Colors.error,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 24,
  },
  resendSection: {
    alignItems: "center",
    gap: 12,
  },
  resendHint: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    textAlign: "center",
  },
  successBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  successText: {
    fontSize: 14,
    color: Colors.success,
    fontWeight: "600",
  },
});
