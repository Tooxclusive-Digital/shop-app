import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type Props = {
  firstName: string;
  lastName: string;
  email: string;
  error: string | null;
  onFirstNameChange: (v: string) => void;
  onLastNameChange: (v: string) => void;
};

export function ProfileEditForm({
  firstName,
  lastName,
  email,
  error,
  onFirstNameChange,
  onLastNameChange,
}: Props) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.flex}
    >
      <View style={styles.form}>
        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={styles.label}>First Name</Text>
            <TextInput
              style={styles.input}
              value={firstName}
              onChangeText={onFirstNameChange}
              placeholder="First name"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Last Name</Text>
            <TextInput
              style={styles.input}
              value={lastName}
              onChangeText={onLastNameChange}
              placeholder="Last name"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />
          </View>
        </View>

        <View style={styles.readOnlyField}>
          <Text style={styles.label}>Email</Text>
          <View style={styles.readOnlyInput}>
            <Ionicons
              name="lock-closed-outline"
              size={14}
              color={Colors.placeholder}
            />
            <Text style={styles.readOnlyText}>{email}</Text>
          </View>
          <Text style={styles.hint}>Email cannot be changed</Text>
        </View>

        {error && (
          <View style={styles.errorBox}>
            <Ionicons
              name="alert-circle-outline"
              size={14}
              color={Colors.error}
            />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  form: { gap: 16 },
  row: { flexDirection: "row", gap: 12 },
  field: { flex: 1, gap: 6 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
  readOnlyField: { gap: 6 },
  readOnlyInput: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    backgroundColor: Colors.muted,
  },
  readOnlyText: { fontSize: 14, color: Colors.placeholder, flex: 1 },
  hint: { fontSize: 11, color: Colors.subtle },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error, flex: 1 },
});
