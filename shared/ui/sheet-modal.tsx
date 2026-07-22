import {
  Modal,
  Pressable,
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Colors } from "@/shared/constants/colors";
import { useIsTablet } from "@/shared/hooks/use-is-tablet";

type Props = {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Show the drag handle bar at the top (default true). */
  showHandle?: boolean;
  /** Wrap the sheet in a KeyboardAvoidingView — use for sheets with
   * text inputs (default false). */
  keyboardAvoiding?: boolean;
  /** Extra styles merged onto the sheet container (e.g. maxHeight). */
  sheetStyle?: StyleProp<ViewStyle>;
  /** Built-in 20pt padding (default true). Sheets whose header/body carry
   * their own padding should pass false. */
  padded?: boolean;
  /** Passed through to the underlying Modal. */
  onShow?: () => void;
};

/**
 * The app-wide bottom-sheet convention in one place.
 *
 * Phone: the familiar full-width sheet sliding up from the bottom.
 * Tablet: the same sheet, but constrained to a centered 560pt column so
 * it doesn't stretch across the whole 1024pt window — the iPad
 * equivalent of a form sheet, without changing any sheet's content.
 *
 * New sheets should use this instead of hand-rolling
 * Modal + backdrop + sheet styles; existing feature sheets can migrate
 * screen-by-screen.
 */
export function SheetModal({
  visible,
  onClose,
  children,
  showHandle = true,
  keyboardAvoiding = false,
  sheetStyle,
  padded = true,
  onShow,
}: Props) {
  const isTablet = useIsTablet();

  const sheet = (
    <View
      style={[
        styles.sheet,
        !padded && styles.unpadded,
        isTablet && styles.sheetTablet,
        sheetStyle,
      ]}
    >
      {showHandle && <View style={styles.handle} />}
      {children}
    </View>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onShow={onShow}
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.kavFill}
          pointerEvents="box-none"
        >
          <View
            style={[
              styles.sheet,
              styles.sheetInFlow,
              !padded && styles.unpadded,
              isTablet && styles.sheetTablet,
              sheetStyle,
            ]}
          >
            {showHandle && <View style={styles.handle} />}
            {children}
          </View>
        </KeyboardAvoidingView>
      ) : (
        sheet
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  kavFill: { flex: 1, justifyContent: "flex-end" },
  // In the keyboard-avoiding branch the sheet participates in flex layout
  // instead of absolute positioning, so the KAV can push it up.
  sheetInFlow: {
    position: "relative",
    bottom: undefined,
    left: undefined,
    right: undefined,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    // Safety ceiling — a tall sheet scrolls internally instead of growing
    // past the top of the screen. Individual sheets can lower this via
    // sheetStyle.
    maxHeight: "90%",
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  // Centered column on tablets — a bottom "form sheet" rather than a
  // full-width slab; rounded on all corners since it floats.
  sheetTablet: {
    left: undefined,
    right: undefined,
    alignSelf: "center",
    width: 560,
    bottom: 40,
    borderRadius: 24,
  },
  // Keeps a little top inset so the handle never sits flush with the edge.
  unpadded: { padding: 0, paddingTop: 12 },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: Colors.borderLight,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
});
