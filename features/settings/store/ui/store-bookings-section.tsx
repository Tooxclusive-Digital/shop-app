import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/shared/constants/colors";
import { Toggle } from "@/shared/ui/toggle";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { NAV_CONTEXT_KEY } from "@/features/more/hooks/use-nav-context";

type BookingsSwitch = {
  enabled: boolean;
  /** Upcoming appointments at this store. */
  inUseCount: number;
  canDisable: boolean;
  inUseReason: string | null;
};

/**
 * "This store takes bookings", as admin's Store settings → Bookings
 * (#106, backend #143). Bookings are per store. While customers have
 * upcoming appointments here it can't be turned off, and says why.
 * Saves straight away, apart from the store form's Save, and refreshes
 * the store list so the tabs and menu follow.
 */
export function StoreBookingsSection({
  storeId,
  canEdit,
}: {
  storeId: string;
  canEdit: boolean;
}) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const qc = useQueryClient();
  const key = ["store-bookings", storeId];

  const { data } = useQuery({
    queryKey: key,
    enabled: !!session?.backendTokens?.accessToken && !!storeId,
    queryFn: async () => {
      const res = await axios.get(`/api/stores/${storeId}/bookings`);
      return (res.data.data ?? res.data) as BookingsSwitch;
    },
  });

  const update = useMutation({
    mutationFn: async (enabled: boolean) => {
      await axios.patch(`/api/stores/${storeId}/bookings`, { enabled });
    },
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: key }),
        qc.invalidateQueries({ queryKey: ["stores"] }),
        qc.invalidateQueries({ queryKey: NAV_CONTEXT_KEY }),
        qc.invalidateQueries({ queryKey: ["subscriptions", "me"] }),
      ]),
    onError: (e) =>
      Alert.alert(
        "Not changed",
        getApiErrorMessage(e) ?? "Could not change bookings for this store.",
      ),
  });

  if (!data) return null;

  const locked = data.enabled && !data.canDisable;
  const explainLock = () =>
    Alert.alert(
      "Bookings can't be turned off yet",
      data.inUseReason ??
        `Customers have ${data.inUseCount} upcoming appointment${data.inUseCount === 1 ? "" : "s"} at this store.`,
    );

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Bookings</Text>
      <View style={styles.row}>
        <View style={styles.text}>
          <Text style={styles.label}>This store takes bookings</Text>
          <Text style={styles.hint}>
            Appointments for services, with Bookings in this store&apos;s
            menu.
          </Text>
          {locked && (
            <Pressable onPress={explainLock} hitSlop={6}>
              <Text style={styles.why}>Why can&apos;t I turn this off?</Text>
            </Pressable>
          )}
        </View>
        <Toggle
          value={data.enabled}
          disabled={!canEdit || locked || update.isPending}
          onValueChange={(v) => update.mutate(v)}
          accessibilityLabel="This store takes bookings"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 14,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  text: { flex: 1, minWidth: 0, gap: 2 },
  label: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  hint: { fontSize: 12, color: Colors.placeholder, lineHeight: 17 },
  why: { fontSize: 12, fontWeight: "600", color: Colors.primary, marginTop: 4 },
});
