import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  TextInputProps,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "../constants/colors";

type InputProps = TextInputProps & {
  label?: string;
  error?: string;
  required?: boolean;
  leftIcon?: keyof typeof Feather.glyphMap;
  rightIcon?: keyof typeof Feather.glyphMap;
  onRightIconPress?: () => void;
  isPassword?: boolean;
};

export function Input({
  label,
  error,
  required,
  leftIcon,
  rightIcon,
  onRightIconPress,
  isPassword,
  ...props
}: InputProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View style={styles.wrapper}>
      {!!label && (
        <Text style={styles.label}>
          {label}
          {required && <Text style={styles.required}> *</Text>}
        </Text>
      )}

      <View style={[styles.inputRow, !!error && styles.inputError]}>
        {leftIcon && (
          <Feather
            name={leftIcon}
            size={18}
            color={Colors.foregroundMuted}
            style={styles.leftIcon}
          />
        )}

        <TextInput
          style={styles.input}
          placeholderTextColor={Colors.foregroundMuted}
          secureTextEntry={isPassword && !showPassword}
          {...props}
        />

        {isPassword && (
          <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
            <Feather
              name={showPassword ? "eye-off" : "eye"}
              size={18}
              color={Colors.foregroundMuted}
            />
          </Pressable>
        )}

        {rightIcon && !isPassword && (
          <Pressable onPress={onRightIconPress} hitSlop={8}>
            <Feather
              name={rightIcon}
              size={18}
              color={Colors.foregroundMuted}
            />
          </Pressable>
        )}
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  required: {
    color: Colors.error,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    gap: 8,
  },
  inputError: {
    borderColor: Colors.error,
  },
  leftIcon: {
    marginRight: 2,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: Colors.foreground,
  },
  errorText: {
    fontSize: 12,
    color: Colors.error,
  },
});
