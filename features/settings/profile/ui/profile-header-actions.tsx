import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type ViewProps = { isEditing: false; onEdit: () => void };
type EditProps = {
  isEditing: true;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
};
type Props = ViewProps | EditProps;

export function ProfileHeaderActions(props: Props) {
  if (!props.isEditing) {
    return (
      <Pressable
        onPress={props.onEdit}
        style={({ pressed }) => [styles.editBtn, pressed && { opacity: 0.7 }]}
      >
        <Ionicons name="create-outline" size={16} color={Colors.primary} />
        <Text style={styles.editBtnText}>Edit</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.actions}>
      <Pressable onPress={props.onCancel} style={styles.cancelBtn}>
        <Text style={styles.cancelBtnText}>Cancel</Text>
      </Pressable>
      <Pressable
        onPress={props.onSave}
        style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.8 }]}
        disabled={props.saving}
      >
        {props.saving ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.saveBtnText}>Save</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 8, alignItems: "center" },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  editBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  cancelBtnText: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  saveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    minWidth: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: { fontSize: 13, fontWeight: "600", color: "#fff" },
});
