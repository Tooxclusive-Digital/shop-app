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
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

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
          <Text style={styles.roleText}>{user.role}</Text>
        </View>
      ) : null}
    </View>
  );
}

function InviteSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { data: roles } = useCompanyRoles();
  const invite = useInviteUser();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState<string | null>(null);

  const reset = () => {
    setName("");
    setEmail("");
    setRoleId(null);
  };

  const canSubmit =
    name.trim().length >= 2 && /\S+@\S+\.\S+/.test(email.trim());

  const submit = async () => {
    try {
      await invite.mutateAsync({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        companyRoleId: roleId ?? undefined,
      });
      Alert.alert("Invite sent", `${email.trim()} will receive an email.`);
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

        <View style={styles.sheetBody}>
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
          <View style={styles.roleWrap}>
            {(roles ?? []).map((r) => {
              const active = roleId === r.id;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => setRoleId(active ? null : r.id)}
                  style={[styles.roleChip, active && styles.roleChipActive]}
                >
                  <Text
                    style={[
                      styles.roleChipText,
                      active && styles.roleChipTextActive,
                    ]}
                  >
                    {r.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Button
            onPress={submit}
            disabled={!canSubmit}
            loading={invite.isPending}
            fullWidth
          >
            Send invite
          </Button>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

export function TeamScreen() {
  const { permissions } = useAuthPermissions();
  const { canManagePermissions } = useTeamPermissions(permissions);
  const contentWidth = useContentWidth();
  const { data, isLoading, refetch } = useCompanyUsers();
  const [refreshing, setRefreshing] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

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
          canManagePermissions ? (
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
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}

      <InviteSheet visible={inviteOpen} onClose={() => setInviteOpen(false)} />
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
    fontWeight: "700",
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
  sheetTitle: { fontSize: 16, fontWeight: "700", color: "#1a1a2e" },
  sheetBody: { padding: 16, gap: 8 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#55556b",
    marginTop: 8,
  },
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
  roleWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  roleChip: {
    borderWidth: 1,
    borderColor: "#e2e2ef",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  roleChipActive: {
    borderColor: Colors.primary ?? "#4032c8",
    backgroundColor: Colors.primaryLight ?? "#f5f5ff",
  },
  roleChipText: { fontSize: 12, fontWeight: "600", color: "#55556b" },
  roleChipTextActive: { color: Colors.primary ?? "#4032c8" },
});
