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
import { useMySubscription } from "@/features/subscriptions/hooks/use-my-subscription";
import { isEnterprisePlan } from "@/features/subscriptions/config/plan-features.map";
import { useNavContext } from "@/features/more/hooks/use-nav-context";
import {
  buildSections,
  filterSections,
} from "@/features/more/data/more-sections";
import { AccordionSection } from "./accordion-section";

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
  // Same condition the tab bar uses to swap Products out for Customers.
  const showProducts = hasBookings && bookingsEnabled;

  // Feeds filterSections' plan gate, and buildSections' possessive
  // wording — see possessive() in more-sections.ts.
  const { data: subscription } = useMySubscription();
  const isEnterprise = isEnterprisePlan(subscription?.plan?.name);

  // Same call and same reasoning admin's sidebar uses (see
  // use-nav-context.ts): plugins and per-company capabilities that
  // decide what this list should hide, in one request rather than
  // several. Undefined fields (still loading) mean "show it for now" —
  // both buildSections and filterSections default that way so nothing
  // flickers away and back as this resolves.
  const { data: navContext } = useNavContext();
  const pluginsOffCount = navContext
    ? Object.values(navContext.plugins).filter((on) => on === false).length
    : undefined;

  const sections = filterSections(
    buildSections(
      pendingDispatches.length,
      showProducts,
      navContext?.capabilities.hasMultipleLocations,
      isEnterprise,
      navContext?.capabilities.hasProducts,
      pluginsOffCount,
      // Hidden for Enterprise, and until the plan is known.
      subscription === undefined || isEnterprise,
    ),
    permissions,
    subscription?.plan?.name,
    navContext?.plugins,
  );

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

      <DrawerItemList {...props} />

      {/* Every section is an accordion — a mix of expandable sections and
          one-tap rows read as two different kinds of thing in the same
          list, and the one-tap rows were the ones people missed. Only one
          opens at a time, so the list stays short enough to scan. */}
      <View style={styles.accordionStack}>
        {sections.map((section) => (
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
        ))}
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
  accordionStack: { paddingTop: 20 },
});
