import {
  View,
  Text,
  StyleSheet,
  Image,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useCallback, useMemo } from "react";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  usePublishedStorefrontOverride,
  useActiveThemeId,
} from "../hooks/use-storefront";
import { HeaderWash } from "@/shared/ui/header-wash";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { Colors } from "@/shared/constants/colors";
import { SkeletonBox } from "@/shared/ui/skeleton";
import type { ThemeGalleryItem } from "../types/storefront.type";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

const DEFAULT_THEME_ID = "019bacc9-5933-7f51-bb6c-df5ab583c255";

const THEMES: ThemeGalleryItem[] = [
  {
    id: DEFAULT_THEME_ID,
    name: "Modave",
    description: "Your current storefront theme (editable)",
    imageSrc:
      "https://centa-hr.s3.amazonaws.com/019b40f4-a8f1-7b26-84d0-45069767fa8c/modave.jpg",
    disabled: false,
  },
  {
    id: "soon-1",
    name: "Razzi",
    description: "New layout & blocks",
    imageSrc:
      "https://centa-hr.s3.amazonaws.com/019b40f4-a8f1-7b26-84d0-45069767fa8c/68747470733a2f2f6e696e657468656d652e636f6d2f696d616765732f7374796c65722f73686f702e706e67.png",
    disabled: true,
  },
  {
    id: "soon-2",
    name: "Venam",
    description: "Premium look & feel",
    imageSrc:
      "https://centa-hr.s3.amazonaws.com/019b40f4-a8f1-7b26-84d0-45069767fa8c/theme3.png",
    disabled: true,
  },
];

function ThemeCard({
  theme,
  isActive,
  onPress,
}: {
  theme: ThemeGalleryItem;
  isActive: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.themeCard,
        isActive && styles.themeCardActive,
        theme.disabled && styles.themeCardDisabled,
        pressed && !theme.disabled && styles.themeCardPressed,
      ]}
      onPress={theme.disabled ? undefined : onPress}
      disabled={theme.disabled}
    >
      {/* Image */}
      <View style={styles.themeImageWrapper}>
        <Image
          source={{ uri: theme.imageSrc }}
          style={styles.themeImage}
          resizeMode="cover"
        />

        {/* Gradient overlay */}
        <View style={styles.themeOverlay} />

        {/* Active ring */}
        {isActive && <View style={styles.activeRing} />}

        {/* Bottom content */}
        <View style={styles.themeBottom}>
          <View style={styles.themeBottomLeft}>
            <Text style={styles.themeName}>{theme.name}</Text>
            {theme.description && (
              <Text style={styles.themeDesc} numberOfLines={1}>
                {theme.description}
              </Text>
            )}
          </View>

          <View
            style={[
              styles.themeBadge,
              isActive
                ? styles.themeBadgeActive
                : theme.disabled
                  ? styles.themeBadgeSoon
                  : styles.themeBadgeAvailable,
            ]}
          >
            <Text
              style={[
                styles.themeBadgeText,
                isActive
                  ? styles.themeBadgeTextActive
                  : theme.disabled
                    ? styles.themeBadgeTextSoon
                    : styles.themeBadgeTextAvailable,
              ]}
            >
              {isActive
                ? "Active"
                : theme.disabled
                  ? "Coming Soon"
                  : "Available"}
            </Text>
          </View>
        </View>

        {/* Hover customize hint */}
        {!theme.disabled && !isActive && (
          <View style={styles.customizeHint}>
            <Feather name="layout" size={16} color="#fff" />
            <Text style={styles.customizeHintText}>Customize</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

function ThemesScreenInner() {
  const contentWidth = useContentWidth();
  const { themeId: activeThemeId, isLoading } = useActiveThemeId();
  const { refetch, isLoading: refetching } = usePublishedStorefrontOverride();

  const available = useMemo(() => THEMES.filter((t) => !t.disabled), []);
  const comingSoon = useMemo(() => THEMES.filter((t) => t.disabled), []);

  const onRefresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const handleThemePress = (theme: ThemeGalleryItem) => {
    if (theme.disabled) return;
    Alert.alert(theme.name, "Go to Edit Website to customize this theme.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Edit Website",
        onPress: () => router.push("/(screens)/online-store/customise" as any),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader title="Themes" />

      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, contentWidth]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refetching}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Store Customisation</Text>
          <Text style={styles.pageSubtitle}>
            Pick a theme to start editing logo, SEO, header, footer and
            homepage.
          </Text>
        </View>

        {/* Available themes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Available Themes</Text>

          {isLoading ? (
            <SkeletonBox height={220} borderRadius={16} />
          ) : (
            <View style={styles.themeGrid}>
              {available.map((t) => (
                <ThemeCard
                  key={t.id}
                  theme={t}
                  isActive={activeThemeId === t.id}
                  onPress={() => handleThemePress(t)}
                />
              ))}
            </View>
          )}
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Coming soon */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Coming Soon</Text>
          <View style={styles.themeGrid}>
            {comingSoon.map((t) => (
              <ThemeCard key={t.id} theme={t} isActive={false} />
            ))}
          </View>
        </View>

        <View style={{ height: 40 }} />
      </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 0 },

  pageHeader: { marginBottom: 20, gap: 4 },
  pageTitle: { fontSize: 20, fontWeight: "600", color: Colors.foreground },
  pageSubtitle: { fontSize: 13, color: Colors.placeholder, lineHeight: 18 },

  section: { gap: 12, marginBottom: 8 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  themeGrid: { gap: 12 },

  themeCard: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
  },
  themeCardActive: {
    borderColor: Colors.primary,
  },
  themeCardDisabled: { opacity: 0.7 },
  themeCardPressed: { opacity: 0.85 },

  themeImageWrapper: {
    position: "relative",
    aspectRatio: 16 / 9,
    backgroundColor: Colors.muted,
  },
  themeImage: {
    width: "100%",
    height: "100%",
  },
  themeOverlay: {
    ...StyleSheet.absoluteFill,
    // RN doesn't support gradient — use a dark bottom overlay:
    backgroundColor: "transparent",
  },
  activeRing: {
    ...StyleSheet.absoluteFill,
    borderWidth: 3,
    borderColor: Colors.primary,
    borderRadius: 14,
  },
  themeBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    padding: 12,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  themeBottomLeft: { flex: 1, marginRight: 8 },
  themeName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
  },
  themeDesc: {
    fontSize: 11,
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
  },
  themeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  themeBadgeActive: { backgroundColor: Colors.primary },
  themeBadgeSoon: { backgroundColor: "rgba(255,255,255,0.2)" },
  themeBadgeAvailable: { backgroundColor: Colors.warningLight },
  themeBadgeText: { fontSize: 10, fontWeight: "600" },
  themeBadgeTextActive: { color: "#fff" },
  themeBadgeTextSoon: { color: "rgba(255,255,255,0.85)" },
  themeBadgeTextAvailable: { color: Colors.warning },

  customizeHint: {
    position: "absolute",
    top: "50%",
    left: 0,
    right: 0,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    transform: [{ translateY: -12 }],
  },
  customizeHintText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },

  divider: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginVertical: 20,
  },
});

export function ThemesScreen() {
  return (
    <PermissionScreenGate anyOf={["stores.update"]} name="Themes">
      <ThemesScreenInner />
    </PermissionScreenGate>
  );
}
