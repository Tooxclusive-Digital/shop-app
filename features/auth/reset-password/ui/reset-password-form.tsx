import {
  View,
  Text,
  StyleSheet,
} from "react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Feather } from "@expo/vector-icons";
import { resetPasswordSchema } from "../model/reset-password.schema";
import { useResetPassword } from "../hooks/use-reset-password";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { FormError } from "@/shared/ui/form-error";
import { Fonts } from "@/shared/constants/fonts";
import { Colors } from "@/shared/constants/colors";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export default function ResetPasswordForm({ token }: { token: string }) {
  const { resetPassword, error, loading, done } = useResetPassword(token);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", passwordConfirmation: "" },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    await resetPassword(values.password, values.passwordConfirmation);
  };

  if (done) {
    return (
      <View style={styles.scrollContent}>
        <View style={styles.inner}>
          <View style={styles.successIcon}>
            <Feather name="check" size={28} color={Colors.primary} />
          </View>
          <Text style={styles.title}>Password reset</Text>
          <Text style={styles.subtitle}>
            Taking you back to log in with your new password.
          </Text>
        </View>
      </View>
    );
  }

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
        <View style={styles.header}>
          <Text style={styles.title}>Set a new password</Text>
          <Text style={styles.subtitle}>
            Choose a new password for your account.
          </Text>
        </View>

        <View style={styles.form}>
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="New Password"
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

          <Button onPress={handleSubmit(onSubmit)} loading={loading}>
            Reset Password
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
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 60,
  },
  inner: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 36,
    width: "100%",
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontFamily: Fonts.bold,
    color: "#1a1a2e",
    marginBottom: 4,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    fontFamily: Fonts.regular,
    color: "#8888a0",
    textAlign: "center",
  },
  form: {
    gap: 16,
    width: "100%",
  },
});
