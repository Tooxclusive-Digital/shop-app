import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";

type Props = {
  open: boolean;
  onClose: () => void;
};

// No Services row: this sheet only opens from the calendar, which is
// bookings-only, so everyone who can reach it already has Services as a
// tab (see (tabs)/_layout.tsx's BOOKINGS_TAB_CONFIG). Listing it here
// sent them somewhere they had a permanent shortcut to. The
// (screens)/bookings/services route still exists for merchants without
// the tab — they just never see this sheet.
//
// No Settings row either: Require Booking Approval and Google Calendar
// (the only two things that used to live behind it) moved onto the
// Plugins screen, which is top-level in the drawer now — nothing
// booking-specific is left to scope a "Settings" row to here.
const ITEMS: { label: string; icon: keyof typeof Feather.glyphMap; route: string }[] = [
  { label: "Categories", icon: "folder", route: "/(screens)/bookings/categories" },
  { label: "Add-ons", icon: "plus-circle", route: "/(screens)/bookings/addons" },
  { label: "Staff", icon: "users", route: "/(screens)/bookings/staff" },
];

// Entry point to the booking setup screens — the tab bar carries the
// day-to-day ones (calendar, services), so the things you configure once
// live one tap away behind this gear menu instead of taking tab slots.
export function ManageBookingSheet({ open, onClose }: Props) {
  return (
    <SheetModal visible={open} onClose={onClose}>
      <Text style={styles.title}>Manage bookings</Text>
      <View style={styles.list}>
        {ITEMS.map((item) => (
          <Pressable
            key={item.route}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            onPress={() => {
              onClose();
              router.push(item.route as any);
            }}
          >
            <View style={styles.iconWrap}>
              <Feather name={item.icon} size={16} color={Colors.primary} />
            </View>
            <Text style={styles.rowLabel}>{item.label}</Text>
            <Feather
              name="chevron-right"
              size={16}
              color={Colors.placeholder}
            />
          </Pressable>
        ))}
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  list: { marginTop: 12, gap: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 10,
  },
  rowPressed: { backgroundColor: Colors.muted },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: { flex: 1, fontSize: 14, fontWeight: "600", color: Colors.foreground },
});
