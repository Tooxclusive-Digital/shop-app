import { Text, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";

/**
 * The asterisk marking a required field.
 *
 * Its own component because the mark used to be part of the label string
 * ("Email *"), which meant it inherited the label's muted grey and read as
 * punctuation rather than a requirement. Rendering it separately lets it
 * carry the error colour — the same one the field turns when that
 * requirement is not met.
 */
export function RequiredMark() {
  return (
    <Text style={styles.mark} accessibilityLabel="required">
      {" *"}
    </Text>
  );
}

const styles = StyleSheet.create({
  mark: { color: Colors.error, fontWeight: "600" },
});
