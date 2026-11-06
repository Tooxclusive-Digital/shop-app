import {
  View,
  Text,
  Pressable,
  StyleSheet,
  FlatList,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useUpdateOrderOriginLocation } from "../hooks/use-orders";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { usePersonLocations } from "@/shared/hooks/use-person-locations";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  currentLocationId?: string | null;
  currentLocationName?: string | null;
};

export function EditOriginLocationSheet({
  open,
  onClose,
  orderId,
  currentLocationId,
  currentLocationName,
}: Props) {
  const { activeStoreId } = useStoreScope();
  const { data: storeLocationList = [] } = useGetStoreLocations(activeStoreId);
  // Only where this person works; every location with locations.all
  // (docs/location-access).
  const { mine: locations } = usePersonLocations(
    storeLocationList,
    (l: any) => l.locationId,
  );
  const updateLocation = useUpdateOrderOriginLocation();

  const handleSelect = async (locationId: string) => {
    if (locationId === currentLocationId) {
      onClose();
      return;
    }
    try {
      await updateLocation.mutateAsync({ orderId, locationId });
      onClose();
    } catch (e: any) {
      Alert.alert(
        "Error",
        getApiErrorMessage(e) ??
          "Could not update fulfillment location — please try again.",
      );
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      keyboardAvoiding
      padded={false}
      showHandle={true}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Fulfillment Location</Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      {!!currentLocationName && (
        <View style={styles.currentBox}>
          <Text style={styles.currentLabel}>Current location</Text>
          <Text style={styles.currentValue}>{currentLocationName}</Text>
        </View>
      )}

      <FlatList
        data={locations}
        ListEmptyComponent={
          <Text style={styles.empty}>
            You don&apos;t work at any location in this store.
          </Text>
        }
        keyExtractor={(l: any) => l.locationId}
        renderItem={({ item: l }: any) => (
          <Pressable
            style={[
              styles.pickerRow,
              currentLocationId === l.locationId && styles.pickerRowActive,
            ]}
            disabled={updateLocation.isPending}
            onPress={() => handleSelect(l.locationId)}
          >
            <Text
              style={[
                styles.pickerRowText,
                currentLocationId === l.locationId &&
                  styles.pickerRowTextActive,
              ]}
            >
              {l.name}
            </Text>
            {currentLocationId === l.locationId && (
              <Feather name="check" size={18} color={Colors.primary} />
            )}
          </Pressable>
        )}
        ListFooterComponent={<View style={{ height: 40 }} />}
      />
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 13, color: Colors.placeholder, padding: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  currentBox: {
    margin: 20,
    marginBottom: 0,
    backgroundColor: Colors.muted,
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  currentLabel: { fontSize: 13, color: Colors.placeholder },
  currentValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  pickerRowActive: { backgroundColor: Colors.primaryLight },
  pickerRowText: { fontSize: 15, color: Colors.foreground },
  pickerRowTextActive: { color: Colors.primary, fontWeight: "600" },
});
