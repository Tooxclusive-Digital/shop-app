import {
  View,
  Text,
  Modal,
  Pressable,
  FlatList,
  StyleSheet,
  TextInput,
  RefreshControl,
  Alert,
} from "react-native";
import { useCallback, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useTeamPermissions } from "../hooks/use-team-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import {
  useCompanyUsers,
  useCompanyRoles,
  useInviteUser,
  type CompanyUser,
} from "../hooks/use-team";
import { useStores } from "@/shared/hooks/use-stores";
import { DropdownButton } from "@/shared/ui/dropdown-button";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { roleSummary } from "../lib/role-summary";

// Role names can come back as raw slugs (e.g. "warehouse_manager") rather
// than display-ready strings — replace separators with spaces and title-
// case each word so the dropdown shows "Warehouse Manager" instead.
function humanizeRoleName(s: string) {
  return s
    .replace(/[_-]+/g, " ")
    .trim()
    .split(" ")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}

function initials(u: CompanyUser) {
  const f = (u.firstName ?? "").trim();
  const l = (u.lastName ?? "").trim();
  const s = `${f.charAt(0)}${l.charAt(0)}`.toUpperCase();
  return s || u.email.charAt(0).toUpperCase();
}

function UserRow({ user }: { user: CompanyUser }) {
  const name =
    `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.email;
  return (
    <View style={styles.userRow}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initials(user)}</Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={styles.userName} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.userEmail} numberOfLines={1}>
          {user.email}
        </Text>
      </View>
      {user.role ? (
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{humanizeRoleName(user.role)}</Text>
        </View>
      ) : null}
    </View>
  );
}

function InviteSheet({
  visible,
  onClose,
  firstStaff = false,
}: {
  visible: boolean;
  onClose: () => void;
  /** The business's first staff member: the note after says what they'll
   * see and that their name shows on what they do (docs/simple-by-default). */
  firstStaff?: boolean;
}) {
  const { data: roles } = useCompanyRoles();
  const { stores } = useStores();
  const invite = useInviteUser();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState<string | null>(null);
  const [storeIds, setStoreIds] = useState<string[]>([]);

  const toggleStore = (id: string) => {
    setStoreIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const reset = () => {
    setName("");
    setEmail("");
    setRoleId(null);
    setStoreIds([]);
  };

  const canSubmit =
    name.trim().length >= 2 && /\S+@\S+\.\S+/.test(email.trim());

  const submit = async () => {
    try {
      await invite.mutateAsync({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        companyRoleId: roleId ?? undefined,
        storeIds,
      });
      const role = (roles ?? []).find((r) => r.id === roleId);
      Alert.alert(
        "Invite sent",
        firstStaff
          ? [
              `${name.trim()} can sign in${role ? ` as ${humanizeRoleName(role.name)}` : ""} once they accept the email sent to ${email.trim()}.`,
              roleSummary(role?.name),
              "You'll see their name on what they do.",
            ].join(" ")
          : `${email.trim()} will receive an email.`,
      );
      reset();
      onClose();
    } catch (err: unknown) {
      Alert.alert(
        "Invite failed",
        getApiErrorMessage(err) ?? "Could not send the invite",
      );
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.sheet} edges={["top", "bottom"]}>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Invite team member</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <Feather name="x" size={22} color="#55556b" />
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior="padding"
        >
        <KeyboardAwareScrollView
          style={styles.sheetScroll}
          contentContainerStyle={styles.sheetBody}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.label}>Full name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Ada Obi"
            autoCapitalize="words"
          />

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="ada@yourbusiness.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>Role</Text>
          <DropdownButton
            label="Select role"
            value={roleId ?? ""}
            onChange={(v) => setRoleId(v || null)}
            options={(roles ?? []).map((r) => ({
              label: humanizeRoleName(r.name),
              value: r.id,
            }))}
          />

          <Text style={styles.label}>Store Access</Text>
          <Text style={styles.sublabel}>
            Select which stores this user can access.
          </Text>
          <View style={styles.storeList}>
            {(stores ?? []).length === 0 ? (
              <Text style={styles.emptyStoresText}>No stores found.</Text>
            ) : (
              stores.map((store) => {
                const active = storeIds.includes(store.id);
                return (
                  <Pressable
                    key={store.id}
                    onPress={() => toggleStore(store.id)}
                    style={styles.storeRow}
                  >
                    <Text style={styles.storeRowLabel}>{store.name}</Text>
                    <View
                      style={[
                        styles.storeCheckbox,
                        active && styles.storeCheckboxActive,
                      ]}
                    >
                      {active && (
                        <Feather name="check" size={13} color="#fff" />
                      )}
                    </View>
                  </Pressable>
                );
              })
            )}
          </View>

          <Button
            onPress={submit}
            disabled={!canSubmit}
            loading={invite.isPending}
            fullWidth
          >
            Send invite
          </Button>
        </KeyboardAwareScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

export function TeamScreen() {
  const { permissions } = useAuthPermissions();
  const { canInviteUsers } = useTeamPermissions(permissions);
  const contentWidth = useContentWidth();
  const { data, isLoading, refetch } = useCompanyUsers();
  const [refreshing, setRefreshing] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const solo = (data?.length ?? 0) <= 1;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader
        title="Team"
        right={
          canInviteUsers ? (
            <Pressable
              style={styles.headerAddBtn}
              onPress={() => setInviteOpen(true)}
            >
              <Feather name="user-plus" size={20} color="#fff" />
            </Pressable>
          ) : undefined
        }
      />


      {isLoading ? (
        <SkeletonList RowComponent={() => <SkeletonListRow hasAvatar />} />
      ) : !data?.length ? (
        <EmptyState
          title="Just you so far"
          description="Invite staff to help run your store."
        />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(u) => u.id}
          renderItem={({ item }) => (
            <RowCard>
              <UserRow user={item} />
            </RowCard>
          )}
          // Just the owner: the way to add someone, said plainly, in
          // place of a team screen with no team (docs/simple-by-default).
          ListFooterComponent={
            solo && canInviteUsers ? (
              <View style={styles.door}>
                <Text style={styles.doorText}>
                  Just you so far. When you hire someone, add them here: they
                  get their own sign-in and see what their role covers.
                </Text>
                <Button onPress={() => setInviteOpen(true)} fullWidth>
                  Add a staff member
                </Button>
              </View>
            ) : null
          }
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}

      <InviteSheet
        visible={inviteOpen}
        onClose={() => setInviteOpen(false)}
        firstStaff={solo}
      />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: Colors.background ?? "#f7f7fa",
  },
  pad: { padding: 12 },
  headerAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: { paddingTop: 4, paddingBottom: 40 },
  door: { paddingHorizontal: 16, paddingTop: 20, gap: 14 },
  doorText: { fontSize: 14, lineHeight: 20, color: Colors.foregroundMuted },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryMuted ?? "#e8e9ff",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primary ?? "#4032c8",
  },
  userInfo: { flex: 1, gap: 2 },
  userName: { fontSize: 14, fontWeight: "600", color: "#1a1a2e" },
  userEmail: { fontSize: 12, color: "#8888a0" },
  roleBadge: {
    backgroundColor: "#f4f4f8",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  roleText: { fontSize: 11, fontWeight: "600", color: "#55556b" },
  sheet: { flex: 1, backgroundColor: "#fff" },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f5",
  },
  sheetTitle: { fontSize: 16, fontWeight: "600", color: "#1a1a2e" },
  sheetScroll: { flex: 1 },
  sheetBody: { padding: 16, gap: 8, paddingBottom: 32 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#55556b",
    marginTop: 8,
  },
  sublabel: { fontSize: 12, color: "#8888a0", marginTop: -4 },
  input: {
    borderWidth: 1,
    borderColor: "#e2e2ef",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: "#1a1a2e",
    backgroundColor: "#fafafc",
  },
  storeList: { gap: 8, marginBottom: 12 },
  emptyStoresText: { fontSize: 13, color: "#8888a0" },
  storeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#e2e2ef",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  storeRowLabel: { fontSize: 14, fontWeight: "600", color: "#1a1a2e" },
  storeCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#d5d5e0",
    alignItems: "center",
    justifyContent: "center",
  },
  storeCheckboxActive: {
    backgroundColor: Colors.primary ?? "#4032c8",
    borderColor: Colors.primary ?? "#4032c8",
  },
});
