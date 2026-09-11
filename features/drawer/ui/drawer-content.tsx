import { useState } from "react";
import { View, Pressable, StyleSheet, Image, Text, Alert } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  DrawerContentScrollView,
  DrawerItemList,
  type DrawerContentComponentProps,
} from "expo-router/drawer";
import { Colors } from "@/shared/constants/colors";
import { useGetProfile } from "@/features/settings/profile/hooks/use-profile";
import { useGetUnreadCount } from "@/features/notifications/hooks/use-notifications";
import { useListDispatches } from "@/features/inventory/dispatches/hooks/use-dispatches";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { unregisterPushToken } from "@/shared/hooks/use-push-notifications";
import {
  usePlanFeature,
  useBookingsEnabled,
} from "@/features/subscriptions/hooks/use-plan-feature";
import {
  buildSections,
  filterSections,
  type MoreSection,
} from "@/features/more/data/more-sections";
import { MoreSectionCard } from "@/features/more/ui/more-section-card";
import { AccordionSection } from "./accordion-section";

/** These sections read as one-time configuration / account-level rather than
 * daily operational tasks, so they collapse into accordion rows in the
 * drawer instead of taking a full drill-down card each. */
const ACCORDION_SLUGS = new Set([
  "delivery-payments",
  "website",
  "account",
  "support",
  "marketing",
]);

/**
 * Sections with a top-level `route` and no items (currently only Analytics)
 * are a single destination — flattened into a one-item section so
 * MoreSectionCard renders it the same as every other category. Mirrors the
 * normalization previously done in the standalone More tab screen.
 */
function normalizeSection(
  section: MoreSection,
): MoreSection & { isSingleItem?: boolean } {
  if (section.route && !section.groups && section.items.length === 0) {
    return {
      ...section,
      route: undefined,
      isSingleItem: true,
      items: [
        {
          label: section.title,
          icon: section.icon,
          route: section.route,
          permissions: section.permissions,
          locked: section.locked,
        },
      ],
    };
  }
  return section;
}

const SHORTCUTS: {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  route: string;
}[] = [
  { label: "Analytics", icon: "bar-chart", route: "/(screens)/analytics" },
  { label: "Inventory", icon: "layers", route: "/(screens)/inventory" },
  { label: "Campaign", icon: "radio", route: "/(screens)/campaigns" },
  { label: "Quotes", icon: "book-open", route: "/(screens)/quotes" },
  { label: "Invoices", icon: "file-text", route: "/(screens)/invoices" },
];

export function DrawerContent(props: DrawerContentComponentProps) {
  const { data: profile } = useGetProfile();
  const { data: unreadData } = useGetUnreadCount();
  const unreadCount = unreadData?.count ?? 0;
  const { permissions } = useAuthPermissions();
  const { data: pendingDispatches = [] } = useListDispatches("pending");
  const { signOut } = useAuthStore();
  const axios = useAxiosAuth();

  const handleSignOut = () => {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          // Before the token is cleared — otherwise this device keeps
          // receiving the signed-out user's notifications.
          await unregisterPushToken(axios);
          await signOut();
          // Clear the whole stack, not just swap the current screen —
          // otherwise (tabs)/(drawer) (and any other authenticated
          // screens visited this session) stay cached underneath and can
          // resurface on the next sign-in/register instead of the
          // intended destination.
          if (router.canDismiss()) router.dismissAll();
          router.replace("/(auth)/welcome");
        },
      },
    ]);
  };

  const { hasAccess: hasBookings } = usePlanFeature("bookings");
  const { bookingsEnabled } = useBookingsEnabled();
  const showCustomers = hasBookings && bookingsEnabled;

  const sections = filterSections(
    buildSections(pendingDispatches.length, showCustomers),
    permissions,
  ).map(normalizeSection);

  const [openSlug, setOpenSlug] = useState<string | null>(null);

  const initials = profile
    ? `${profile.first_name?.[0] ?? ""}${profile.last_name?.[0] ?? ""}`.toUpperCase() ||
      profile.email?.[0]?.toUpperCase() ||
      "?"
    : "?";

  const avatarUrl = profile?.avatar ?? null;

  return (
    <DrawerContentScrollView {...props} showsVerticalScrollIndicator={false}>
      <View style={styles.top}>
        <Pressable
          onPress={() => router.push("/(screens)/settings/profile" as any)}
          style={({ pressed }) => pressed && styles.pressed}
          hitSlop={8}
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarInitials}>{initials}</Text>
            </View>
          )}
        </Pressable>

        <View style={styles.topActions}>
          <Pressable
            onPress={() => router.push("/(screens)/notifications" as any)}
            style={({ pressed }) => pressed && styles.pressed}
            hitSlop={8}
          >
            <View>
              <Feather name="bell" size={24} color={Colors.foreground} />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 99 ? "99+" : String(unreadCount)}
                  </Text>
                </View>
              )}
            </View>
          </Pressable>

          {/* A second way out. Tapping the strip beside the drawer is
              meant to close it, but with drawerType "slide" the overlay
              is translated along with the content, so part of that strip
              falls outside its hit area and the tap does nothing — an X
              is where people look anyway. */}
          <Pressable
            onPress={() => props.navigation.closeDrawer()}
            style={({ pressed }) => pressed && styles.pressed}
            hitSlop={8}
            accessibilityLabel="Close menu"
          >
            <Feather name="x" size={24} color={Colors.foreground} />
          </Pressable>
        </View>
      </View>

      <View style={styles.shortcuts}>
        <Text style={styles.shortcutsLabel}>Shortcuts</Text>
        <View style={styles.shortcutsGrid}>
          {SHORTCUTS.map((item) => (
            <Pressable
              key={item.route}
              style={({ pressed }) => [
                styles.shortcutTile,
                pressed && styles.pressed,
              ]}
              onPress={() => router.push(item.route as any)}
            >
              <View style={styles.shortcutIconWrap}>
                <Feather name={item.icon} size={18} color={Colors.primary} />
              </View>
              <Text style={styles.shortcutLabel} numberOfLines={2}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <DrawerItemList {...props} />

      <View style={styles.sectionStack}>
        {sections
          .filter((section) => !ACCORDION_SLUGS.has(section.slug))
          .map((section) => (
            <MoreSectionCard
              key={section.slug}
              section={section}
              showTitle={!section.isSingleItem && section.slug !== "finance"}
            />
          ))}
      </View>

      <View style={styles.accordionStack}>
        {sections
          .filter(
            (section) =>
              ACCORDION_SLUGS.has(section.slug) && section.slug !== "website",
          )
          .map((section) => {
            if (section.slug === "delivery-payments") {
              const website = sections.find((s) => s.slug === "website");
              return (
                <AccordionSection
                  key={section.slug}
                  section={{
                    ...section,
                    icon: "settings",
                    items: [
                      ...section.items,
                      ...(website ? website.items : []),
                    ],
                  }}
                  title="Store Settings"
                  open={openSlug === section.slug}
                  onToggle={() =>
                    setOpenSlug((prev) =>
                      prev === section.slug ? null : section.slug,
                    )
                  }
                />
              );
            }
            return (
              <AccordionSection
                key={section.slug}
                section={section}
                open={openSlug === section.slug}
                onToggle={() =>
                  setOpenSlug((prev) =>
                    prev === section.slug ? null : section.slug,
                  )
                }
              />
            );
          })}
      </View>

      <View style={styles.signOutStack}>
        <Pressable
          style={({ pressed }) => [
            styles.signOutRow,
            pressed && styles.itemPressed,
          ]}
          onPress={handleSignOut}
        >
          <View style={styles.iconWrap}>
            <Feather name="log-out" size={18} color={Colors.error} />
          </View>
          <Text style={styles.signOutLabel}>Log Out</Text>
        </Pressable>
      </View>

      <View style={{ height: 40 }} />
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingBottom: 12,
  },
  topActions: { flexDirection: "row", alignItems: "center", gap: 18 },
  pressed: { opacity: 0.7 },
  signOutStack: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  signOutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 13,
  },
  iconWrap: { width: 22, alignItems: "center" },
  itemPressed: { backgroundColor: Colors.muted },
  signOutLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: Colors.error,
  },
  avatar: { width: 34, height: 34, borderRadius: 17 },
  avatarPlaceholder: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatarInitials: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  shortcuts: { paddingHorizontal: 2, paddingTop: 8, paddingBottom: 12 },
  shortcutsLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  shortcutsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  shortcutTile: {
    width: 54,
    alignItems: "center",
    gap: 6,
  },
  shortcutIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  shortcutLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
    lineHeight: 12,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.error,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: { fontSize: 9, fontWeight: "600", color: "#fff" },
  sectionStack: { gap: 24, paddingTop: 16, marginHorizontal: -16 },
  accordionStack: { paddingTop: 20 },
});
