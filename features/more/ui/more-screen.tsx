import { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Image,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { openAdminWeb } from "@/features/notifications/lib/web-only-link";
import { Colors } from "@/shared/constants/colors";
import { useContentWidth } from "@/shared/ui/content-container";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useGetProfile } from "@/features/settings/profile/hooks/use-profile";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { unregisterPushToken } from "@/shared/hooks/use-push-notifications";
import { useMoreSections } from "../hooks/use-more-sections";
import type { MoreItem } from "../data/more-sections";

type Row = MoreItem & { key: string };
type Group = { title: string; rows: Row[] };

function RowIcon({ item }: { item: MoreItem }) {
  const color = item.destructive ? Colors.error : Colors.foregroundMuted;
  return item.iconSet === "mci" ? (
    <MaterialCommunityIcons name={item.icon as any} size={20} color={color} />
  ) : (
    <Feather name={item.icon as any} size={20} color={color} />
  );
}

function MenuRow({ item, last }: { item: Row; last: boolean }) {
  const disabled = !!item.locked || !!item.comingSoon;
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        if (item.onPress) item.onPress();
        else if (item.webPath) openAdminWeb(item.webPath);
        else if (item.route) router.push(item.route as any);
      }}
      style={({ pressed }) => [
        styles.row,
        !last && styles.rowDivider,
        pressed && styles.pressed,
      ]}
      accessibilityState={{ disabled }}
    >
      <RowIcon item={item} />
      <Text
        style={[
          styles.rowLabel,
          item.destructive && styles.destructive,
          disabled && styles.muted,
        ]}
        numberOfLines={1}
      >
        {item.label}
      </Text>
      {item.comingSoon ? (
        <Text style={styles.rowNote}>Soon</Text>
      ) : item.locked ? (
        <Feather name="lock" size={15} color={Colors.placeholder} />
      ) : item.badge ? (
        <Text style={styles.rowNote}>{item.badge}</Text>
      ) : null}
      {!disabled && (
        <Feather
          name={item.webPath ? "external-link" : "chevron-right"}
          size={item.webPath ? 16 : 18}
          color={Colors.placeholder}
        />
      )}
    </Pressable>
  );
}

/**
 * Everything that isn't a tab, in one flat list grouped by job, as the
 * redesign's More tab (it replaces the drawer, whose seven collapsed
 * groups hid tools behind vague names). Sections and their gating come
 * from useMoreSections, the drawer's own rules.
 */
export function MoreScreen() {
  const contentWidth = useContentWidth();
  const { sections } = useMoreSections();
  const { data: profile } = useGetProfile();
  const { signOut } = useAuthStore();
  const axios = useAxiosAuth();
  const [query, setQuery] = useState("");

  const groups = useMemo<Group[]>(() => {
    const out: Group[] = [];
    // Sections that are a single screen (Store settings, Plugins) sit
    // together as rows, not as headings with nothing under them.
    const singles: Row[] = [];
    for (const s of sections) {
      if (s.route && !s.items.length && !s.groups?.length) {
        singles.push({
          key: s.slug,
          label: s.title,
          icon: s.icon,
          route: s.route,
          locked: s.locked,
          badge: s.badge,
        });
        continue;
      }
      const rows: Row[] = [
        ...s.items,
        ...(s.groups ?? []).flatMap((g) => g.items),
      ].map((item, i) => ({ ...item, key: `${s.slug}-${i}` }));
      if (rows.length) out.push({ title: s.title, rows });
    }
    if (singles.length) {
      // Help stays last.
      const helpAt = out.findIndex((g) => g.title === "Help");
      const store = { title: "Store", rows: singles };
      if (helpAt >= 0) out.splice(helpAt, 0, store);
      else out.push(store);
    }
    const q = query.trim().toLowerCase();
    if (!q) return out;
    return out
      .map((g) => ({
        ...g,
        rows: g.rows.filter((r) => r.label.toLowerCase().includes(q)),
      }))
      .filter((g) => g.rows.length);
  }, [sections, query]);

  const name =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    profile?.email ||
    "";
  const initials =
    `${profile?.first_name?.[0] ?? ""}${profile?.last_name?.[0] ?? ""}`.toUpperCase() ||
    profile?.email?.[0]?.toUpperCase() ||
    "?";

  const handleSignOut = () => {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          await unregisterPushToken(axios);
          await signOut();
          if (router.canDismiss()) router.dismissAll();
          router.replace("/(auth)/welcome");
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <KeyboardAwareScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>More</Text>

          <Pressable
            style={({ pressed }) => [styles.profile, pressed && styles.pressed]}
            onPress={() => router.push("/(screens)/settings/profile" as any)}
          >
            {profile?.avatar ? (
              <Image source={{ uri: profile.avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            )}
            <View style={styles.profileText}>
              <Text style={styles.profileName} numberOfLines={1}>
                {name}
              </Text>
              <Text style={styles.profileSub} numberOfLines={1}>
                Profile and notifications
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color={Colors.placeholder} />
          </Pressable>

          <View style={styles.search}>
            <Feather name="search" size={18} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Find a tool or setting"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="Find a tool or setting"
            />
          </View>

          {groups.map((g) => (
            <View key={g.title} style={styles.group}>
              <Text style={styles.groupTitle}>{g.title}</Text>
              {g.rows.map((r, i) => (
                <MenuRow key={r.key} item={r} last={i === g.rows.length - 1} />
              ))}
            </View>
          ))}
          {query.trim() !== "" && groups.length === 0 && (
            <Text style={styles.empty}>Nothing matches “{query.trim()}”.</Text>
          )}

          {query.trim() === "" && (
            <Pressable
              style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
              onPress={handleSignOut}
            >
              <Feather name="log-out" size={20} color={Colors.error} />
              <Text style={[styles.rowLabel, styles.destructive]}>Log out</Text>
            </Pressable>
          )}
        </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  title: {
    fontSize: 22,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: Colors.foreground,
  },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 16,
    paddingVertical: 8,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 15, fontWeight: "600", color: Colors.foregroundMuted },
  profileText: { flex: 1, minWidth: 0, gap: 2 },
  profileName: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  profileSub: { fontSize: 13, color: Colors.foregroundMuted },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 42,
    paddingHorizontal: 12,
    marginTop: 12,
    borderRadius: 10,
    backgroundColor: Colors.muted,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    color: Colors.foreground,
    padding: 0,
  },
  group: { marginTop: 22 },
  groupTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    marginBottom: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 48,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: "500", color: Colors.foreground },
  rowNote: { fontSize: 13, fontWeight: "600", color: Colors.foregroundMuted },
  destructive: { color: Colors.error },
  muted: { color: Colors.placeholder },
  pressed: { opacity: 0.6 },
  empty: { marginTop: 24, fontSize: 14, color: Colors.foregroundMuted },
  signOut: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 48,
    marginTop: 24,
  },
});
