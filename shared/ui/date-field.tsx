import { useState } from "react";
import { format } from "date-fns";
import { Platform, Pressable, Text, StyleSheet } from "react-native";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { Feather } from "@expo/vector-icons";
import { SheetModal } from "./sheet-modal";
import { Colors } from "@/shared/constants/colors";

function formatDate(date: Date) {
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Picks a date as "YYYY-MM-DD".
 *
 * Uses the OS picker rather than an in-app calendar sheet: merchants
 * already know their phone's date wheel, it handles locale, first day of
 * week and month lengths without us reimplementing them, and it is the
 * control every other app on the device uses for this.
 *
 * The two platforms need different calls, which is what this wrapper
 * hides: Android's component form is unreliable, so it uses the
 * imperative DateTimePickerAndroid.open() that puts up its own dialog,
 * while iOS has no dialog of its own and is wrapped in a sheet here so
 * it does not render into the surrounding layout.
 */
export function DateField({
  value,
  onChange,
  placeholder = "Select date",
  minimumDate,
  maximumDate,
}: {
  value: string; // "YYYY-MM-DD" or ""
  onChange: (value: string) => void;
  placeholder?: string;
  minimumDate?: Date;
  maximumDate?: Date;
}) {
  const [iosOpen, setIosOpen] = useState(false);

  // Parsed as local midnight, deliberately: "2026-09-26" alone would be
  // read as UTC and render as the 25th anywhere west of it.
  const dateValue = value ? new Date(`${value}T00:00:00`) : new Date();

  const commit = (date: Date) => {
    // format(), not toISOString(): the picker hands back local midnight,
    // and toISOString() converts to UTC before the date is read off it.
    // Anywhere east of UTC that lands on the previous day — in Lagos
    // (UTC+1), picking the 26th produced "2026-09-25". It also made the
    // round trip lossy, since dateValue above parses back as local time.
    onChange(format(date, "yyyy-MM-dd"));
  };

  const openAndroid = () => {
    DateTimePickerAndroid.open({
      value: dateValue,
      mode: "date",
      minimumDate,
      maximumDate,
      onChange: (event, picked) => {
        // 'dismissed' arrives with no date when the user backs out —
        // keeping the current value rather than treating cancel as a pick.
        if (event.type !== "set" || !picked) return;
        commit(picked);
      },
    });
  };

  return (
    <>
      <Pressable
        style={styles.field}
        onPress={() =>
          Platform.OS === "android" ? openAndroid() : setIosOpen(true)
        }
      >
        <Text style={value ? styles.valueText : styles.placeholderText}>
          {value ? formatDate(dateValue) : placeholder}
        </Text>
        <Feather name="calendar" size={16} color={Colors.placeholder} />
      </Pressable>

      {/* iOS has no dialog of its own, and rendering the calendar inline
          puts it in the layout flow — between a form's other fields that
          shoves them apart. A sheet keeps the form intact, and matches
          how Android already behaves: its own dialog covers the screen.

          Done rather than closing on first pick: the inline calendar
          fires onChange as the month is paged too, so an auto-close
          could dismiss before the merchant reached the date. */}
      {Platform.OS === "ios" && (
        <SheetModal visible={iosOpen} onClose={() => setIosOpen(false)}>
          {/* themeVariant is set explicitly because the iOS picker
              follows the SYSTEM appearance, not the
              app's, and this app is light-only (Colors has no dark
              variants and nothing reads useColorScheme). On a phone set
              to dark mode it drew a dark calendar inside this white
              sheet. accentColor matches the app's selected-day colour. */}
          <DateTimePicker
            value={dateValue}
            mode="date"
            display="inline"
            themeVariant="light"
            accentColor={Colors.primary}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            style={styles.iosPicker}
            onChange={(_event, picked) => {
              if (picked) commit(picked);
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
  iosPicker: { alignSelf: "stretch" },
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
