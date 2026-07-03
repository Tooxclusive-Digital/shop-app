import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../constants/colors";

export function FormError({ message }: { message: string }) {
  return (
    <View style={styles.box}>
      <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.errorLight,
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: 12,
    padding: 12,
  },
  text: {
    fontSize: 13,
    color: Colors.error,
    flex: 1,
  },
});
