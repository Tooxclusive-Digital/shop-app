import { Text, Pressable, StyleSheet, Alert } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/shared/constants/colors";
import { SwitchRow } from "@/shared/ui/switch-row";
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
  last,
}: {
  storeId: string;
  canEdit: boolean;
  last?: boolean;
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
    <SwitchRow
      label="Takes bookings"
      hint="Appointments for services, with Bookings in this store's menu."
      value={data.enabled}
      disabled={!canEdit || locked || update.isPending}
      onValueChange={(v) => update.mutate(v)}
      last={last}
    >
      {locked && (
        <Pressable onPress={explainLock} hitSlop={6}>
          <Text style={styles.why}>Why can&apos;t I turn this off?</Text>
        </Pressable>
      )}
    </SwitchRow>
  );
}

const styles = StyleSheet.create({
  why: { marginTop: 4, fontSize: 13, fontWeight: "600", color: Colors.primary },
});
