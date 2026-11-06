import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { SectionHeading } from "@/shared/ui/section-heading";
import { SwitchRow } from "@/shared/ui/switch-row";
import { BottomActionBar } from "@/shared/ui/bottom-action-bar";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useServices } from "@/features/booking/services/hooks/use-services";
import {
  useCreateResource,
  useResource,
  useUpdateResource,
} from "../hooks/use-resources";
import type { BookingResourceWithServices } from "../types/resource.type";

/**
 * Add or edit a staff member (or room, or anything bookable), on its own
 * page; it was a sheet with a second sheet inside for services. The
 * services they do are a tick list on the page now.
 */
export function ResourceFormScreen({ resourceId }: { resourceId?: string }) {
  const { data: resource, isLoading } = useResource(resourceId ?? null);
  if (resourceId && (isLoading || !resource)) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <WashHeader title="Staff member" />
        {isLoading ? (
          <ActivityIndicator color={Colors.primary} style={styles.loading} />
        ) : (
          <Text style={styles.missing}>This staff member was removed.</Text>
        )}
      </SafeAreaView>
    );
  }
  return <ResourceForm key={resource?.id ?? "new"} resource={resource ?? null} />;
}

function ResourceForm({
  resource,
}: {
  resource: BookingResourceWithServices | null;
}) {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const { data: services = [] } = useServices();
  const create = useCreateResource();
  const update = useUpdateResource(resource?.id ?? "");
  const isEdit = !!resource;

  const [name, setName] = useState(resource?.name ?? "");
  const [role, setRole] = useState(resource?.role ?? "");
  const [timezone, setTimezone] = useState(resource?.timezone ?? "");
  const [isActive, setIsActive] = useState(resource?.isActive ?? true);
  const [serviceIds, setServiceIds] = useState<string[]>(
    resource?.serviceIds ?? [],
  );
  const [error, setError] = useState<string | null>(null);

  const toggle = (id: string) =>
    setServiceIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );

  const save = async () => {
    if (!name.trim()) return setError("Enter a name");
    setError(null);
    const body = {
      name: name.trim(),
      role: role.trim() || undefined,
      timezone: timezone.trim() || undefined,
      isActive,
      serviceIds,
    };
    try {
      if (resource) await update.mutateAsync(body);
      else await create.mutateAsync({ storeId: activeStoreId ?? "", ...body });
      router.back();
    } catch (e) {
      setError(getApiErrorMessage(e) ?? "That didn't save. Try again.");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <WashHeader title={isEdit ? "Staff member" : "New staff member"} />

        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.field}>
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Jordan Lee"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Role (optional)</Text>
            <TextInput
              style={styles.input}
              value={role}
              onChangeText={setRole}
              placeholder="e.g. Stylist"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="words"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Time zone (optional)</Text>
            <TextInput
              style={styles.input}
              value={timezone}
              onChangeText={setTimezone}
              placeholder="e.g. Africa/Lagos"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="none"
            />
          </View>

          <View style={styles.section}>
            <SectionHeading
              title="Services they do"
              right={
                <Text style={styles.count}>
                  {serviceIds.length} of {services.length}
                </Text>
              }
            />
            {services.length === 0 ? (
              <Text style={styles.none}>
                No services yet. Add services first, then pick them here.
              </Text>
            ) : (
              <View>
                {services.map((s, i) => {
                  const checked = serviceIds.includes(s.id);
                  return (
                    <Pressable
                      key={s.id}
                      style={({ pressed }) => [
                        styles.serviceRow,
                        i < services.length - 1 && styles.divider,
                        pressed && styles.pressed,
                      ]}
                      onPress={() => toggle(s.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked }}
                    >
                      <Text style={styles.serviceName} numberOfLines={1}>
                        {s.name}
                      </Text>
                      <View style={[styles.box, checked && styles.boxOn]}>
                        {checked && (
                          <Feather name="check" size={14} color="#fff" />
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <SwitchRow
            label="Active"
            hint={isActive ? "Customers can book them." : "Hidden from booking."}
            value={isActive}
            onValueChange={setIsActive}
            last
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </KeyboardAwareScrollView>

        <BottomActionBar
          primary={{
            label: isEdit ? "Save changes" : "Add staff member",
            onPress: save,
            loading: create.isPending || update.isPending,
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 20 },
  loading: { marginTop: 40 },
  missing: {
    marginTop: 16,
    paddingHorizontal: 16,
    fontSize: 15,
    color: Colors.foregroundMuted,
  },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: "500", color: Colors.foregroundMuted },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: Colors.foreground,
  },
  section: { gap: 4 },
  count: { fontSize: 13, color: Colors.foregroundMuted },
  none: { fontSize: 14, color: Colors.foregroundMuted, paddingVertical: 6 },
  serviceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 50,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pressed: { opacity: 0.6 },
  serviceName: { flex: 1, minWidth: 0, fontSize: 15, color: Colors.foreground },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  boxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  error: { fontSize: 14, color: Colors.error },
});
