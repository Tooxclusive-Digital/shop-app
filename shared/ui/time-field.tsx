import { useState } from "react";
import { Platform, Pressable, Text, StyleSheet } from "react-native";
import { SheetModal } from "./sheet-modal";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

/** 24-hour "HH:mm" shown in the viewer's own convention, so a merchant
 * who thinks in am/pm isn't forced to translate. */
function formatTime(value: string) {
  const [h, m] = value.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return value;
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

/** "HH:mm" -> a Date today at that time, which is what the picker takes.
 * An unset field opens at 09:00 rather than the current time: these are
 * opening hours, and "now" is rarely the answer. */
function toDate(value: string) {
  const [h, m] = (value || "09:00").split(":").map(Number);
  const d = new Date();
  d.setHours(Number.isNaN(h) ? 9 : h, Number.isNaN(m) ? 0 : m, 0, 0);
  return d;
}

/** Back to the only format the booking endpoints accept. */
function toHHmm(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}

/**
 * Picks a time as "HH:mm", the only format the booking endpoints accept.
 *
 * A plain TextInput can't do this on a phone: `keyboardType="numeric"`
 * has no colon key on iOS, so a merchant literally cannot type "09:30".
 * Admin gets this free from `<input type="time">`; the OS picker is the
 * native equivalent, and it handles am/pm/24h by locale without us
 * maintaining a list.
 *
 * The two platforms need different calls, which is what this wrapper
 * hides: Android's component form is unreliable for time, so it uses the
 * imperative DateTimePickerAndroid.open() that puts up its own dialog,
 * while iOS has no dialog of its own and is wrapped in a sheet here so
 * it does not render into the surrounding layout.
 */
export function TimeField({
  value,
  onChange,
  placeholder = "Select time",
  disabled = false,
  accessibilityLabel,
}: {
  /** "HH:mm", or "" when unset. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const [iosOpen, setIosOpen] = useState(false);

  const dateValue = toDate(value);

  const openAndroid = () => {
    DateTimePickerAndroid.open({
      value: dateValue,
      mode: "time",
      is24Hour: true,
      display: "clock",
      onChange: (event, picked) => {
        // 'dismissed' arrives with no date when the user backs out —
        // keeping the current value rather than treating cancel as a pick.
        if (event.type !== "set" || !picked) return;
        onChange(toHHmm(picked));
      },
    });
  };

  return (
    <>
      <Pressable
        style={[styles.field, disabled && styles.fieldDisabled]}
        disabled={disabled}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        onPress={() =>
          Platform.OS === "android" ? openAndroid() : setIosOpen(true)
        }
      >
        <Text style={value ? styles.valueText : styles.placeholderText}>
          {value ? formatTime(value) : placeholder}
        </Text>
        <Feather name="clock" size={16} color={Colors.placeholder} />
      </Pressable>

      {/* iOS has no dialog of its own, and rendering the spinner inline
          puts it in the layout flow — in a list of rows (weekly hours has
          seven) that shoves the row's own fields apart and drops a picker
          between them. A sheet keeps the row intact, and matches how
          Android already behaves: its own dialog covers the screen.

          Done rather than live-commit-and-close: the spinner fires
          onChange for every value it passes through while scrolling, so
          closing on the first one would dismiss the sheet the moment the
          merchant started spinning. */}
      {Platform.OS === "ios" && (
        <SheetModal visible={iosOpen} onClose={() => setIosOpen(false)}>
          {/* textColor and themeVariant are set explicitly because the
              iOS picker follows the SYSTEM appearance, not the
              app's, and this app is light-only (Colors has no dark
              variants and nothing reads useColorScheme). On a phone set
              to dark mode the picker drew dark-on-dark inside this white
              sheet and read as an empty grey block. style's height is
              needed too — the spinner collapses without one. */}
          <DateTimePicker
            value={dateValue}
            mode="time"
            display="spinner"
            themeVariant="light"
            textColor={Colors.foreground}
            style={styles.iosPicker}
            onChange={(_event, picked) => {
              if (picked) onChange(toHHmm(picked));
            }}
          />
          <Pressable
            style={styles.doneBtn}
            onPress={() => setIosOpen(false)}
          >
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </SheetModal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: Colors.card,
  },
  fieldDisabled: { opacity: 0.5 },
  iosPicker: { height: 200, alignSelf: "stretch" },
  doneBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  doneText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  valueText: { fontSize: 15, color: Colors.foreground },
  placeholderText: { fontSize: 15, color: Colors.placeholder },
});
