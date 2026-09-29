// features/storefront/ui/customiser-lite-screen.tsx
import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
  Linking,
} from "react-native";
import { Toggle } from "@/shared/ui/toggle";
import { SafeAreaView } from "react-native-safe-area-context";
import { MediaPickerSheet } from "@/features/media/ui/media-picker-sheet";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { NavItemsEditor } from "./nav-items-editor";
import { SegmentedTabs, type SegmentedTab } from "@/shared/ui/segmented-tabs";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import {
  useStorefrontDraft,
  useSaveStorefrontDraft,
  usePublishStorefront,
  useUploadStorefrontImage,
} from "../hooks/use-customiser-lite";
import {
  usePublishedStorefrontOverride,
  useStoreThemeStatus,
  useDraftPreviewToken,
} from "../hooks/use-storefront";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type FormState = {
  logoUrl: string;
  brandColor: string;
  announcementEnabled: boolean;
  announcementText: string;
  heroEyebrow: string;
  heroHeading: string;
  heroDescription: string;
  heroCtaLabel: string;
  heroCtaHref: string;
  heroImageUrl: string;
  heroStripEnabled: boolean;
  heroStripText: string;
  menuAbout: boolean;
  menuContact: boolean;
  menuBlog: boolean;
  navItems: { label: string; href: string }[];
  footerBlurb: string;
  newsletterEnabled: boolean;
  newsletterTitle: string;
  newsletterDescription: string;
  socialFacebook: string;
  socialInstagram: string;
  socialTwitter: string;
  socialLinkedin: string;
  socialYoutube: string;
  footerWhatsappEnabled: boolean;
  footerWhatsappPhone: string;
  footerContactsTitle: string;
  footerContactsLines: string[];
  seoTitle: string;
  seoDescription: string;
  ogImageUrl: string;
  // Product page — mirrors admin's ProductPageEditor. context
  // (CART vs QUOTE) is deliberately not exposed here either, same
  // reasoning as admin: QUOTE replaces add-to-cart with a quote
  // request, so it stays a per-theme setting rather than something a
  // merchant can flip and silently stop their own store taking orders.
  pdpGalleryVariant: "V1" | "V2" | "V3";
  pdpShowInfoSections: boolean;
  pdpRecommendationsVariant: "STACKED" | "TABBED";
};

const get = (obj: unknown, path: string[]): unknown =>
  path.reduce<unknown>(
    (acc, key) =>
      acc && typeof acc === "object"
        ? (acc as Record<string, unknown>)[key]
        : undefined,
    obj,
  );

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Reads an enum-like value, falling back when it isn't one of the
 * known options — a stale/hand-edited config value shouldn't crash the
 * form or silently render an unselected picker. */
function oneOf<T extends string>(v: unknown, options: readonly T[], fallback: T): T {
  return typeof v === "string" && (options as readonly string[]).includes(v)
    ? (v as T)
    : fallback;
}

/**
 * footer.social is stored as a {platform, href} array (matching the
 * admin editor), so each field reads its own entry out by platform
 * rather than by a fixed key.
 */
function socialHref(root: unknown, platform: string): string {
  const list = get(root, ["footer", "social"]);
  if (!Array.isArray(list)) return "";
  const hit = list.find(
    (s) =>
      s &&
      typeof s === "object" &&
      (s as Record<string, unknown>).platform === platform,
  );
  return hit ? str((hit as Record<string, unknown>).href) : "";
}

type DiagramKind =
  | "rail"
  | "grid"
  | "stacked"
  | "tabs"
  | "galleryThumbsLeft"
  | "galleryThumbsRight"
  | "gallerySingle";

/**
 * Tiny schematic previews so non-technical merchants pick layouts by
 * picture, not by words like "rail" or "stacked". The three gallery
 * kinds mirror admin's LayoutChoiceCards exactly (same shapes, same
 * left/right mirroring) — a merchant switching between web and mobile
 * shouldn't have to learn a second picture for the same choice.
 */
function ChoiceDiagram({ kind }: { kind: DiagramKind }) {
  switch (kind) {
    case "rail":
      return (
        <View style={dg.row}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={dg.circle} />
          ))}
        </View>
      );
    case "grid":
      return (
        <View style={dg.gridWrap}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={dg.square} />
          ))}
        </View>
      );
    case "stacked":
      return (
        <View style={dg.stackWrap}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={dg.bar} />
          ))}
        </View>
      );
    case "tabs":
      return (
        <View style={dg.stackWrap}>
          <View style={dg.row}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={[dg.pill, i === 0 && dg.pillActive]} />
            ))}
          </View>
          <View style={[dg.bar, { height: 16 }]} />
        </View>
      );
    // The gallery diagrams show where the thumbnail strip sits (or
    // whether there is one at all) rather than naming it, same as
    // admin's own comment on this — a merchant reads a picture faster
    // than "thumbnails left".
    case "galleryThumbsLeft":
      return (
        <View style={dg.galleryRow}>
          <View style={dg.thumbStack}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={dg.thumbDot} />
            ))}
          </View>
          <View style={dg.galleryMain} />
        </View>
      );
    case "galleryThumbsRight":
      return (
        <View style={dg.galleryRow}>
          <View style={dg.galleryMain} />
          <View style={dg.thumbStack}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={dg.thumbDot} />
            ))}
          </View>
        </View>
      );
    case "gallerySingle":
      return <View style={dg.gallerySingle} />;
  }
}

function ChoiceCards<T extends string>({
  options,
  value,
  onChange,
}: {
  options: {
    value: T;
    label: string;
    diagram: DiagramKind;
  }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={dg.cardsRow}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            style={[dg.card, active && dg.cardActive]}
            onPress={() => onChange(opt.value)}
          >
            <ChoiceDiagram kind={opt.diagram} />
            <Text style={[dg.cardLabel, active && dg.cardLabelActive]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const dg = StyleSheet.create({
  cardsRow: { flexDirection: "row", gap: 10 },
  card: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.muted,
  },
  cardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  cardLabel: { fontSize: 12, fontWeight: "600", color: Colors.foregroundMuted },
  cardLabelActive: { color: Colors.primary },
  row: { flexDirection: "row", gap: 4 },
  circle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.border,
  },
  gridWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    width: 32,
  },
  square: {
    width: 14,
    height: 14,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  stackWrap: { gap: 3, width: 56, alignItems: "stretch" },
  bar: { height: 8, borderRadius: 3, backgroundColor: Colors.border },
  pill: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  pillActive: { backgroundColor: Colors.placeholder },
  galleryRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  thumbStack: { gap: 3 },
  thumbDot: { width: 8, height: 8, borderRadius: 2, backgroundColor: Colors.border },
  galleryMain: { width: 36, height: 36, borderRadius: 4, backgroundColor: Colors.border },
  gallerySingle: { width: 56, height: 36, borderRadius: 4, backgroundColor: Colors.border },
});

function hslToHex(h: number, s: number, l: number): string {
  const sat = s / 100;
  const light = l / 100;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = light - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

const PICKER_HUES = Array.from({ length: 16 }, (_, i) => i * 22.5);
const PICKER_SHADES: [number, number][] = [
  // [saturation, lightness] variants of the chosen hue
  [85, 30],
  [80, 40],
  [75, 50],
  [65, 60],
  [55, 70],
  [45, 82],
];

/** Dependency-free color picker: tap a hue, then a shade of it. */
function HueShadePicker({ onPick }: { onPick: (hex: string) => void }) {
  const [hue, setHue] = useState<number | null>(null);
  return (
    <View style={{ gap: 8 }}>
      <View style={pk.hueRow}>
        {PICKER_HUES.map((h) => (
          <Pressable
            key={h}
            style={[
              pk.hueCell,
              { backgroundColor: hslToHex(h, 75, 50) },
              hue === h && pk.cellActive,
            ]}
            onPress={() => setHue(h)}
          />
        ))}
      </View>
      {hue !== null && (
        <View style={pk.shadeRow}>
          {PICKER_SHADES.map(([sat, light]) => {
            const hex = hslToHex(hue, sat, light);
            return (
              <Pressable
                key={hex}
                style={[pk.shadeCell, { backgroundColor: hex }]}
                onPress={() => onPick(hex)}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}

const pk = StyleSheet.create({
  hueRow: { flexDirection: "row", gap: 3, flexWrap: "wrap" },
  hueCell: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "transparent",
  },
  cellActive: { borderColor: Colors.foreground },
  shadeRow: { flexDirection: "row", gap: 6 },
  shadeCell: { flex: 1, height: 34, borderRadius: 8 },
});

const BRAND_COLOR_PRESETS = [
  "#4F46E5",
  "#0F766E",
  "#B91C1C",
  "#B45309",
  "#1D4ED8",
  "#15803D",
  "#7E22CE",
  "#111827",
];

// Known homepage section types and merchant-friendly labels. Unknown
// (bespoke/agency) types still render generically and are preserved.
const SECTION_META: Record<string, { label: string; toggleable: boolean }> = {
  topCategories: { label: "Shop by category", toggleable: true },
  productCategoryGrid: { label: "Category grid", toggleable: true },
  latestProducts: { label: "New arrivals", toggleable: true },
  onSaleProducts: { label: "Deals & discounts", toggleable: true },
  bestSellersProducts: { label: "Best sellers", toggleable: true },
  productTabs: { label: "Product rails (tabbed)", toggleable: true },
};

// The three product rails and productTabs are two PRESENTATIONS of the same
// content: productTabs shows New/Deals/Best-sellers as tabs in one section;
// the rails show them stacked. The editor exposes this as a single choice.
const RAIL_TYPES = ["latestProducts", "onSaleProducts", "bestSellersProducts"];

type HomeSection = {
  type?: string;
  enabled?: boolean;
  title?: string;
  subtitle?: string;
  [key: string]: unknown;
};

type LiteTab = "homepage" | "product" | "footer";

const LITE_TABS: SegmentedTab<LiteTab>[] = [
  { label: "Homepage", value: "homepage" },
  { label: "Product page", value: "product" },
  { label: "Footer", value: "footer" },
];

function CustomiserLiteInner() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const { data, isLoading } = useStorefrontDraft(activeStoreId);
  const siteDomain = str(get(data?.resolved, ["meta", "primaryDomain"]));
  const save = useSaveStorefrontDraft(activeStoreId);
  const publish = usePublishStorefront(activeStoreId);
  const upload = useUploadStorefrontImage();
  const previewToken = useDraftPreviewToken();
  const { data: publishedOverride } = usePublishedStorefrontOverride();
  const { data: themeStatus } = useStoreThemeStatus();

  const [form, setForm] = useState<FormState | null>(null);
  const [colorSheetOpen, setColorSheetOpen] = useState(false);
  const [sections, setSections] = useState<HomeSection[] | null>(null);
  const [expandedSection, setExpandedSection] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  // Splits what used to be one long scroll — Brand/Announcement/Hero/
  // Homepage sections/Menu all configure the homepage and site nav,
  // Footer/Social/Contact/SEO are all things that live in or feed the
  // footer. Both tabs save through the same handleSave/buildSections,
  // so switching tabs never loses an edit on the other one.
  const [tab, setTab] = useState<LiteTab>("homepage");

  // Prefill from the resolved draft config once it arrives.
  useEffect(() => {
    if (!data?.resolved || form) return;
    const r = data.resolved;
    setForm({
      logoUrl: str(get(r, ["theme", "assets", "logoUrl"])),
      brandColor: str(get(r, ["theme", "colors", "light", "primary"])),
      announcementEnabled:
        (get(r, ["header", "topBar", "enabled"]) as boolean) ?? false,
      announcementText: str(
        get(r, ["header", "topBar", "slides", "0", "text"]),
      ),
      heroEyebrow: str(get(r, ["pages", "home", "hero", "content", "eyebrow"])),
      heroHeading: str(get(r, ["pages", "home", "hero", "content", "heading"])),
      heroDescription: str(
        get(r, ["pages", "home", "hero", "content", "description"]),
      ),
      heroCtaLabel: str(
        get(r, ["pages", "home", "hero", "content", "cta", "label"]),
      ),
      heroCtaHref: str(
        get(r, ["pages", "home", "hero", "content", "cta", "href"]),
      ),
      heroImageUrl: str(get(r, ["pages", "home", "hero", "image", "src"])),
      heroStripEnabled:
        (get(r, ["pages", "home", "hero", "bottomStrip", "enabled"]) as
          boolean | undefined) ?? false,
      heroStripText: str(
        get(r, ["pages", "home", "hero", "bottomStrip", "text"]),
      ),
      menuAbout:
        (get(r, ["ui", "headerMenu", "about"]) as boolean | undefined) ?? true,
      menuContact:
        (get(r, ["ui", "headerMenu", "contact"]) as boolean | undefined) ??
        true,
      menuBlog:
        (get(r, ["ui", "headerMenu", "blog"]) as boolean | undefined) ?? true,
      navItems: Array.isArray(get(r, ["header", "nav", "items"]))
        ? (get(r, ["header", "nav", "items"]) as unknown[])
            .filter(
              (i): i is Record<string, unknown> => !!i && typeof i === "object",
            )
            .map((i) => ({ label: str(i.label), href: str(i.href) }))
            .filter((i) => i.label && i.href)
        : [],
      footerBlurb: str(get(r, ["footer", "brand", "blurb"])),
      newsletterEnabled:
        (get(r, ["footer", "newsletter", "enabled"]) as boolean | undefined) ??
        true,
      newsletterTitle: str(get(r, ["footer", "newsletter", "title"])),
      newsletterDescription: str(
        get(r, ["footer", "newsletter", "description"]),
      ),
      socialFacebook: socialHref(r, "facebook"),
      socialInstagram: socialHref(r, "instagram"),
      socialTwitter: socialHref(r, "twitter"),
      socialLinkedin: socialHref(r, "linkedin"),
      socialYoutube: socialHref(r, "youtube"),
      footerWhatsappEnabled:
        (get(r, ["footer", "whatsapp", "enabled"]) as boolean | undefined) ??
        false,
      footerWhatsappPhone: str(
        get(r, ["footer", "whatsapp", "agents", "0", "phone"]),
      ),
      footerContactsTitle:
        str(get(r, ["footer", "contacts", "title"])) || "Contact",
      footerContactsLines: Array.isArray(
        get(r, ["footer", "contacts", "lines"]),
      )
        ? (get(r, ["footer", "contacts", "lines"]) as unknown[]).map(str)
        : [],
      seoTitle: str(get(r, ["seo", "title"])),
      seoDescription: str(get(r, ["seo", "description"])),
      ogImageUrl: str(get(r, ["seo", "ogImage", "url"])),
      pdpGalleryVariant: oneOf(
        get(r, ["ui", "product", "galleryVariant"]),
        ["V1", "V2", "V3"] as const,
        "V1",
      ),
      pdpShowInfoSections:
        get(r, ["ui", "product", "productDetails", "showInfoSections"]) ===
        true,
      pdpRecommendationsVariant: oneOf(
        get(r, ["ui", "product", "recommendations", "variant"]),
        ["STACKED", "TABBED"] as const,
        "STACKED",
      ),
    });
    const resolvedSections = get(r, ["pages", "home", "sections"]);
    // Category sections always sit first — normalise on load so the
    // editor, the saved array, and the storefront agree.
    const list = Array.isArray(resolvedSections)
      ? ([...resolvedSections] as HomeSection[])
      : [];
    const isCategory = (sec: HomeSection) =>
      sec.type === "topCategories" || sec.type === "productCategoryGrid";
    list.sort((a, b) => (isCategory(a) ? -1 : 0) - (isCategory(b) ? -1 : 0));
    setSections(list);
  }, [data, form]);

  const set = (patch: Partial<FormState>) => {
    setForm((f) => (f ? { ...f, ...patch } : f));
    setDirty(true);
  };

  const hasTabsSection = (sections ?? []).some(
    (sec) => sec.type === "productTabs",
  );

  // Category display: rail (topCategories) vs grid (productCategoryGrid).
  // Both present the same category links — one scrolling rail, one grid —
  // so the editor exposes them as a single choice, like the rails above.
  const hasCategorySection = (sections ?? []).some(
    (sec) => sec.type === "topCategories",
  );
  const categoryMode: "rail" | "grid" = (sections ?? []).some(
    (sec) => sec.type === "productCategoryGrid" && sec.enabled !== false,
  )
    ? "grid"
    : "rail";

  const setCategoryMode = (mode: "rail" | "grid") => {
    setSections((prev) => {
      if (!prev) return prev;
      let next = prev.map((sec) => {
        if (sec.type === "topCategories") {
          return { ...sec, enabled: mode === "rail" };
        }
        if (sec.type === "productCategoryGrid") {
          return { ...sec, enabled: mode === "grid" };
        }
        return sec;
      });
      // Themes usually ship only the rail — synthesise the grid from its
      // category links the first time the merchant switches to it.
      if (
        mode === "grid" &&
        !next.some((sec) => sec.type === "productCategoryGrid")
      ) {
        const railIdx = next.findIndex((sec) => sec.type === "topCategories");
        const rail = next[railIdx];
        if (rail) {
          const grid: HomeSection = {
            type: "productCategoryGrid",
            enabled: true,
            title: rail.title,
            subtitle: rail.subtitle,
            items: rail.categories ?? [],
          };
          next = [
            ...next.slice(0, railIdx + 1),
            grid,
            ...next.slice(railIdx + 1),
          ];
        }
      }
      return next;
    });
    setExpandedSection(null);
    setDirty(true);
  };
  const presentationMode: "tabs" | "stacked" = (sections ?? []).some(
    (sec) => sec.type === "productTabs" && sec.enabled !== false,
  )
    ? "tabs"
    : "stacked";

  const setPresentationMode = (mode: "tabs" | "stacked") => {
    setSections((prev) => {
      if (!prev) return prev;
      return prev.map((sec) => {
        if (sec.type === "productTabs") {
          return { ...sec, enabled: mode === "tabs" };
        }
        if (sec.type && RAIL_TYPES.includes(sec.type)) {
          return { ...sec, enabled: mode === "stacked" };
        }
        return sec;
      });
    });
    setExpandedSection(null);
    setDirty(true);
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    setSections((prev) => {
      if (!prev) return prev;
      const next = [...prev];
      const swap = index + dir;
      if (swap < 0 || swap >= next.length) return prev;
      // The category section is pinned to the top — it can't move, and
      // nothing moves above it.
      const pinned = (sec: HomeSection) =>
        sec.type === "topCategories" || sec.type === "productCategoryGrid";
      if (pinned(next[index]) || pinned(next[swap])) return prev;
      [next[index], next[swap]] = [next[swap], next[index]];
      return next;
    });
    setExpandedSection(null);
    setDirty(true);
  };

  const patchSection = (index: number, patch: Partial<HomeSection>) => {
    setSections((prev) => {
      if (!prev) return prev;
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
    setDirty(true);
  };

  // Which image field the media picker is choosing for; null = closed.
  const [pickerField, setPickerField] = useState<
    "heroImageUrl" | "logoUrl" | "ogImageUrl" | null
  >(null);

  const pickImage = (field: "heroImageUrl" | "logoUrl" | "ogImageUrl") =>
    setPickerField(field);

  const handlePicked = (items: { url: string }[]) => {
    const url = items[0]?.url;
    if (url && pickerField) {
      set({ [pickerField]: url } as Partial<FormState>);
    }
    setPickerField(null);
  };

  const buildSections = () => {
    if (!form) return null;
    // Write base is the RAW draft override — spread it so keys the lite
    // editor doesn't touch (nav, newsletter, sections…) survive the save.
    const o = (data?.override ?? {}) as Record<string, any>;
    const existingSlides: { text: string }[] = Array.isArray(
      o.header?.topBar?.slides,
    )
      ? o.header.topBar.slides
      : [];

    return {
      // First draft row needs the base theme id to insert.
      ...(o?.baseId
        ? {}
        : {
            baseId:
              data?.status?.draft?.baseId ?? data?.status?.published?.baseId,
          }),
      header: {
        ...(o.header ?? {}),
        topBar: {
          ...(o.header?.topBar ?? {}),
          enabled: form.announcementEnabled,
          slides: form.announcementText.trim()
            ? [
                { text: form.announcementText.trim() },
                ...existingSlides.slice(1),
              ]
            : existingSlides,
        },
        // enabled/icons round-trip because the backend replaces `nav`
        // rather than deep-merging it — omitting them would wipe the
        // merchant's icon settings.
        nav: {
          ...(o.header?.nav ?? {}),
          enabled: o.header?.nav?.enabled ?? true,
          icons: o.header?.nav?.icons,
          items: form.navItems,
        },
      },
      seo: {
        ...(o.seo ?? {}),
        title: form.seoTitle,
        description: form.seoDescription,
        ...(form.ogImageUrl
          ? { ogImage: { ...(o.seo?.ogImage ?? {}), url: form.ogImageUrl } }
          : {}),
      },
      ui: {
        ...(o.ui ?? {}),
        headerMenu: {
          ...(o.ui?.headerMenu ?? {}),
          about: form.menuAbout,
          contact: form.menuContact,
          blog: form.menuBlog,
        },
        product: {
          ...(o.ui?.product ?? {}),
          galleryVariant: form.pdpGalleryVariant,
          productDetails: {
            ...(o.ui?.product?.productDetails ?? {}),
            showInfoSections: form.pdpShowInfoSections,
          },
          recommendations: {
            ...(o.ui?.product?.recommendations ?? {}),
            variant: form.pdpRecommendationsVariant,
          },
        },
      },
      ...(form.logoUrl || form.brandColor
        ? {
            theme: {
              ...(o.theme ?? {}),
              ...(form.logoUrl
                ? {
                    assets: {
                      ...(o.theme?.assets ?? {}),
                      logoUrl: form.logoUrl,
                    },
                  }
                : {}),
              ...(/^#[0-9a-fA-F]{6}$/.test(form.brandColor)
                ? {
                    colors: {
                      ...(o.theme?.colors ?? {}),
                      light: {
                        ...(o.theme?.colors?.light ?? {}),
                        primary: form.brandColor,
                      },
                    },
                  }
                : {}),
            },
          }
        : {}),
      // NOTE: footer.bottomBar is intentionally never written — the bottom
      // bar stays SalesCenta-branded and is not merchant-editable.
      footer: {
        ...(o.footer ?? {}),
        brand: { ...(o.footer?.brand ?? {}), blurb: form.footerBlurb },
        newsletter: {
          ...(o.footer?.newsletter ?? {}),
          enabled: form.newsletterEnabled,
          title: form.newsletterTitle,
          description: form.newsletterDescription,
        },
        // Empty fields are dropped rather than stored as blanks, so the
        // storefront only renders icons the merchant actually filled in.
        social: [
          { platform: "facebook", href: form.socialFacebook },
          { platform: "instagram", href: form.socialInstagram },
          { platform: "twitter", href: form.socialTwitter },
          { platform: "linkedin", href: form.socialLinkedin },
          { platform: "youtube", href: form.socialYoutube },
        ].filter((s) => s.href.trim()),
        whatsapp: {
          ...(o.footer?.whatsapp ?? {}),
          enabled: form.footerWhatsappEnabled,
          agents: [
            {
              ...((o.footer?.whatsapp?.agents?.[0] ?? {}) as object),
              phone: form.footerWhatsappPhone.trim(),
            },
          ],
        },
        contacts: {
          ...(o.footer?.contacts ?? {}),
          title: form.footerContactsTitle.trim() || "Contact",
          lines: form.footerContactsLines.map((l) => l.trim()).filter(Boolean),
        },
      },
      pages: {
        ...(o.pages ?? {}),
        home: {
          ...(o.pages?.home ?? {}),
          ...(sections ? { sections } : {}),
          hero: {
            ...(o.pages?.home?.hero ?? {}),
            ...(form.heroImageUrl
              ? {
                  image: {
                    ...(o.pages?.home?.hero?.image ?? {}),
                    src: form.heroImageUrl,
                  },
                }
              : {}),
            content: {
              ...(o.pages?.home?.hero?.content ?? {}),
              eyebrow: form.heroEyebrow,
              heading: form.heroHeading,
              description: form.heroDescription,
              cta: {
                ...(o.pages?.home?.hero?.content?.cta ?? {}),
                label: form.heroCtaLabel,
                href: form.heroCtaHref,
              },
            },
            bottomStrip: {
              ...(o.pages?.home?.hero?.bottomStrip ?? {}),
              enabled: form.heroStripEnabled,
              text: form.heroStripText,
            },
          },
        },
      },
    };
  };

  const handleSave = async () => {
    const sections = buildSections();
    if (!sections) return;
    try {
      await save.mutateAsync(sections);
      setDirty(false);
    } catch (e) {
      Alert.alert("Could not save draft", getApiErrorMessage(e));
    }
  };

  const handlePublish = () => {
    Alert.alert(
      "Publish changes?",
      "Your draft changes will go live on the storefront for customers.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Publish",
          onPress: async () => {
            try {
              // Persist any unsaved edits first, then publish the draft.
              if (dirty) {
                const sections = buildSections();
                if (sections) await save.mutateAsync(sections);
                setDirty(false);
              }
              const result = await publish.mutateAsync();
              // The config change itself always succeeded here (publish
              // would have thrown otherwise) — revalidated:false only
              // means the live site's cached catalog/collections/etc
              // data wasn't poked to refresh immediately (e.g. no
              // domain configured yet), not that publishing failed.
              if (result?.revalidated === false) {
                Alert.alert(
                  "Published",
                  "Your changes were saved, but the live site may take a few minutes to fully update.",
                );
              } else {
                Alert.alert("Published", "Your website has been updated.");
              }
            } catch (e) {
              Alert.alert("Could not publish", getApiErrorMessage(e));
            }
          },
        },
      ],
    );
  };

  // Same contract as admin's handlePreviewDraft: mint a short-lived
  // token, append it to the live domain, open it. The preview token is
  // what makes an unpublished draft renderable at all — the live URL on
  // its own only ever shows what's actually published.
  const handlePreviewDraft = async () => {
    if (!siteDomain) return;
    try {
      const { token } = await previewToken.mutateAsync();
      await Linking.openURL(
        `https://${siteDomain}?preview_token=${encodeURIComponent(token)}`,
      );
    } catch (e) {
      Alert.alert("Couldn't open preview", getApiErrorMessage(e));
    }
  };

  const busy = save.isPending || publish.isPending;

  const categorySwitcher = (
    <View style={styles.presentationBlock}>
      <Text style={styles.fieldLabel}>How categories are shown</Text>
      <ChoiceCards
        options={[
          { value: "rail" as const, label: "Scrolling row", diagram: "rail" },
          { value: "grid" as const, label: "Grid of cards", diagram: "grid" },
        ]}
        value={categoryMode}
        onChange={setCategoryMode}
      />
    </View>
  );

  const presentationSwitcher = (
    <View style={styles.presentationBlock}>
      <Text style={styles.fieldLabel}>
        How New arrivals, Sales &amp; Best sellers are shown
      </Text>
      <ChoiceCards
        options={[
          {
            value: "stacked" as const,
            label: "Own sections",
            diagram: "stacked",
          },
          { value: "tabs" as const, label: "One with tabs", diagram: "tabs" },
        ]}
        value={presentationMode}
        onChange={setPresentationMode}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Edit Website"
          right={
            siteDomain ? (
              <Pressable
                style={styles.visitBtn}
                onPress={() => Linking.openURL(`https://${siteDomain}`)}
              >
                <Feather
                  name="external-link"
                  size={13}
                  color={Colors.primary}
                />
                <Text style={styles.visitBtnText}>Visit website</Text>
              </Pressable>
            ) : undefined
          }
        />

        {isLoading || !form ? (
          <View style={styles.loading}>
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : (
          <KeyboardAvoidingView
            style={styles.flex}
            behavior="padding"
          >
            <KeyboardAwareScrollView
              style={styles.flex}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Status */}
              <View style={styles.statusCard}>
                <View style={styles.statusTopRow}>
                  <View style={styles.statusLeft}>
                    <View
                      style={[
                        styles.statusDot,
                        {
                          backgroundColor: themeStatus?.isLive
                            ? Colors.success
                            : Colors.warning,
                        },
                      ]}
                    />
                    <Text style={styles.statusTitle}>
                      {themeStatus?.isLive ? "Live" : "Not Published"}
                    </Text>
                    {publishedOverride?.status === "draft" && (
                      <View style={styles.draftBadge}>
                        <Text style={styles.draftBadgeText}>
                          Draft pending
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              <View style={styles.tabsWrapper}>
                <SegmentedTabs tabs={LITE_TABS} value={tab} onChange={setTab} />
              </View>

              {tab === "homepage" && (
                <>
              {/* Brand */}
              <Text style={styles.sectionLabel}>Brand</Text>
              <View style={styles.card}>
                <View style={styles.logoRow}>
                  <View style={styles.logoBox}>
                    {form.logoUrl ? (
                      <Image
                        source={{ uri: form.logoUrl }}
                        style={styles.logoImg}
                        resizeMode="contain"
                      />
                    ) : (
                      <Feather name="image" size={18} color={Colors.border} />
                    )}
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.fieldLabel}>Store logo</Text>
                    <Text style={styles.hint}>
                      Shown in the website header and footer.
                    </Text>
                  </View>
                  <Pressable
                    style={styles.smallBtn}
                    onPress={() => pickImage("logoUrl")}
                  >
                    <Text style={styles.smallBtnText}>
                      {form.logoUrl ? "Change" : "Upload"}
                    </Text>
                  </Pressable>
                </View>

                <View style={[styles.logoRow, { marginTop: 10 }]}>
                  <View
                    style={[
                      styles.swatch,
                      {
                        backgroundColor: /^#[0-9a-fA-F]{6}$/.test(
                          form.brandColor,
                        )
                          ? form.brandColor
                          : Colors.border,
                      },
                    ]}
                  />
                  <View style={styles.flex}>
                    <Text style={styles.fieldLabel}>Brand color</Text>
                    <Text style={styles.hint}>
                      Used for buttons and highlights across your website.
                    </Text>
                  </View>
                  <Pressable
                    style={styles.smallBtn}
                    onPress={() => setColorSheetOpen(true)}
                  >
                    <Text style={styles.smallBtnText}>Change</Text>
                  </Pressable>
                </View>
              </View>

              {/* Announcement bar */}
              <Text style={styles.sectionLabel}>Announcement bar</Text>
              <View style={styles.card}>
                <View style={styles.switchRow}>
                  <Text style={styles.fieldLabel}>Show announcement</Text>
                  <Toggle
                    value={form.announcementEnabled}
                    onValueChange={(v) => set({ announcementEnabled: v })}
                  />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Free delivery on orders over ₦50,000"
                  placeholderTextColor={Colors.placeholder}
                  value={form.announcementText}
                  onChangeText={(v) => set({ announcementText: v })}
                />
              </View>

              {/* Hero */}
              <Text style={styles.sectionLabel}>Homepage hero</Text>
              <View style={styles.card}>
                <Pressable
                  style={styles.imagePicker}
                  onPress={() => pickImage("heroImageUrl")}
                >
                  {form.heroImageUrl ? (
                    <Image
                      source={{ uri: form.heroImageUrl }}
                      style={styles.heroImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Feather name="image" size={24} color={Colors.border} />
                    </View>
                  )}
                  <View style={styles.imageOverlay}>
                    {upload.isPending ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Feather name="camera" size={14} color="#fff" />
                        <Text style={styles.imageOverlayText}>
                          Change photo
                        </Text>
                      </>
                    )}
                  </View>
                </Pressable>

                <Text style={styles.fieldLabel}>
                  Small text above the headline
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. New season"
                  placeholderTextColor={Colors.placeholder}
                  value={form.heroEyebrow}
                  onChangeText={(v) => set({ heroEyebrow: v })}
                />
                <Text style={styles.fieldLabel}>Headline</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Discover our latest arrivals"
                  placeholderTextColor={Colors.placeholder}
                  value={form.heroHeading}
                  onChangeText={(v) => set({ heroHeading: v })}
                />
                <Text style={styles.fieldLabel}>Description</Text>
                <TextInput
                  style={[styles.input, styles.multiline]}
                  placeholder="A short supporting sentence."
                  placeholderTextColor={Colors.placeholder}
                  value={form.heroDescription}
                  onChangeText={(v) => set({ heroDescription: v })}
                  multiline
                />
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <Text style={styles.fieldLabel}>Button label</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Shop now"
                      placeholderTextColor={Colors.placeholder}
                      value={form.heroCtaLabel}
                      onChangeText={(v) => set({ heroCtaLabel: v })}
                    />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.fieldLabel}>Button link</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="/catalogue"
                      placeholderTextColor={Colors.placeholder}
                      value={form.heroCtaHref}
                      onChangeText={(v) => set({ heroCtaHref: v })}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                </View>

                <View style={styles.switchRow}>
                  <Text style={styles.fieldLabel}>Strip under hero</Text>
                  <Toggle
                    value={form.heroStripEnabled}
                    onValueChange={(v) => set({ heroStripEnabled: v })}
                  />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Pay on delivery available in Lagos"
                  placeholderTextColor={Colors.placeholder}
                  value={form.heroStripText}
                  onChangeText={(v) => set({ heroStripText: v })}
                />
              </View>

              {/* Homepage sections */}
              <Text style={styles.sectionLabel}>Homepage sections</Text>
              <View style={styles.card}>
                {/* Fallback position when the theme has no Shop by category */}
                {hasTabsSection &&
                  !(sections ?? []).some((x) => x.type === "topCategories") &&
                  presentationSwitcher}
                {(sections ?? []).map((sec, i) => {
                  const meta = sec.type ? SECTION_META[sec.type] : undefined;
                  // Hide whichever presentation isn't in use — those rows
                  // are all force-disabled by the switch above.
                  if (
                    presentationMode === "tabs" &&
                    sec.type &&
                    RAIL_TYPES.includes(sec.type)
                  ) {
                    return null;
                  }
                  if (
                    presentationMode === "stacked" &&
                    sec.type === "productTabs"
                  ) {
                    return null;
                  }
                  // Category display: only the active presentation's row shows.
                  if (categoryMode === "grid" && sec.type === "topCategories") {
                    return null;
                  }
                  if (
                    categoryMode === "rail" &&
                    sec.type === "productCategoryGrid"
                  ) {
                    return null;
                  }
                  const label =
                    meta?.label ?? sec.title ?? sec.type ?? "Section";
                  const isOff = meta?.toggleable && sec.enabled === false;
                  const expanded = expandedSection === i;
                  return (
                    <View key={`${sec.type ?? "s"}-${i}`}>
                      {i > 0 && <View style={styles.divider} />}
                      <View style={styles.sectionRow}>
                        <Pressable
                          style={styles.sectionInfo}
                          onPress={() =>
                            setExpandedSection(expanded ? null : i)
                          }
                        >
                          <Text
                            style={[
                              styles.sectionName,
                              isOff && styles.sectionNameOff,
                            ]}
                            numberOfLines={1}
                          >
                            {label}
                          </Text>
                          {sec.title ? (
                            <Text style={styles.sectionSub} numberOfLines={1}>
                              “{sec.title}”
                            </Text>
                          ) : null}
                        </Pressable>

                        {sec.type !== "topCategories" &&
                          sec.type !== "productCategoryGrid" && (
                            <>
                              <Pressable
                                hitSlop={6}
                                style={styles.arrowBtn}
                                disabled={i === 0}
                                onPress={() => moveSection(i, -1)}
                              >
                                <Feather
                                  name="chevron-up"
                                  size={18}
                                  color={
                                    i === 0 ? Colors.border : Colors.foreground
                                  }
                                />
                              </Pressable>
                              <Pressable
                                hitSlop={6}
                                style={styles.arrowBtn}
                                disabled={i === (sections?.length ?? 0) - 1}
                                onPress={() => moveSection(i, 1)}
                              >
                                <Feather
                                  name="chevron-down"
                                  size={18}
                                  color={
                                    i === (sections?.length ?? 0) - 1
                                      ? Colors.border
                                      : Colors.foreground
                                  }
                                />
                              </Pressable>
                            </>
                          )}

                        {meta?.toggleable && (
                          <Toggle
                            value={sec.enabled !== false}
                            onValueChange={(v) =>
                              patchSection(i, { enabled: v })
                            }
                            style={styles.sectionSwitch}
                          />
                        )}
                      </View>

                      {expanded && (
                        <View style={styles.sectionEdit}>
                          <Text style={styles.fieldLabel}>Display name</Text>
                          <TextInput
                            style={styles.input}
                            placeholder={label}
                            placeholderTextColor={Colors.placeholder}
                            value={str(sec.title)}
                            onChangeText={(v) => patchSection(i, { title: v })}
                          />
                          <Text style={styles.fieldLabel}>Subtitle</Text>
                          <TextInput
                            style={styles.input}
                            placeholder="Optional supporting line"
                            placeholderTextColor={Colors.placeholder}
                            value={str(sec.subtitle)}
                            onChangeText={(v) =>
                              patchSection(i, { subtitle: v })
                            }
                          />

                          {/* Product count applies to rails only —
                              category sections show every category. */}
                          {RAIL_TYPES.includes(sec.type ?? "") && (
                            <>
                              <Text style={styles.fieldLabel}>
                                Products to show
                              </Text>
                              <TextInput
                                style={styles.input}
                                placeholder="6"
                                placeholderTextColor={Colors.placeholder}
                                value={
                                  typeof sec.limit === "number"
                                    ? String(sec.limit)
                                    : ""
                                }
                                keyboardType="number-pad"
                                onChangeText={(v) => {
                                  // Clamped on commit rather than per
                                  // keystroke so the field stays usable
                                  // while typing.
                                  const digits = v.replace(/[^0-9]/g, "");
                                  patchSection(i, {
                                    limit: digits ? Number(digits) : undefined,
                                  });
                                }}
                                onBlur={() => {
                                  const n = Number(sec.limit);
                                  patchSection(i, {
                                    limit: Number.isFinite(n)
                                      ? Math.max(1, Math.min(24, n))
                                      : 6,
                                  });
                                }}
                              />
                              <Text style={styles.hint}>Between 1 and 24.</Text>
                            </>
                          )}
                        </View>
                      )}

                      {/* Display choices sit under the category section */}
                      {(sec.type === "topCategories" ||
                        sec.type === "productCategoryGrid") &&
                        hasCategorySection && (
                          <>
                            <View style={styles.divider} />
                            {categorySwitcher}
                          </>
                        )}
                      {(sec.type === "topCategories" ||
                        sec.type === "productCategoryGrid") &&
                        hasTabsSection && (
                          <>
                            <View style={styles.divider} />
                            {presentationSwitcher}
                          </>
                        )}
                    </View>
                  );
                })}
                {(sections ?? []).length === 0 && (
                  <Text style={styles.hint}>
                    No homepage sections found for this theme.
                  </Text>
                )}
                <Text style={styles.hint}>
                  Tap a section to rename it; use the arrows to reorder. Off
                  sections are hidden from the homepage.
                </Text>
              </View>

              {/* Website pages */}
              <Text style={styles.sectionLabel}>Website menu pages</Text>
              <View style={styles.card}>
                <View style={styles.switchRow}>
                  <Text style={styles.fieldLabel}>About page</Text>
                  <Toggle
                    value={form.menuAbout}
                    onValueChange={(v) => set({ menuAbout: v })}
                  />
                </View>
                <View style={styles.switchRow}>
                  <Text style={styles.fieldLabel}>Contact page</Text>
                  <Toggle
                    value={form.menuContact}
                    onValueChange={(v) => set({ menuContact: v })}
                  />
                </View>
                <View style={styles.switchRow}>
                  <Text style={styles.fieldLabel}>Blog</Text>
                  <Toggle
                    value={form.menuBlog}
                    onValueChange={(v) => set({ menuBlog: v })}
                  />
                </View>
                <Text style={styles.hint}>
                  Hidden pages disappear from the website&apos;s header menu.
                </Text>
              </View>

              {/* Menu items */}
              <Text style={styles.sectionLabel}>Menu items</Text>
              <View style={styles.card}>
                <NavItemsEditor
                  items={form.navItems}
                  headerMenu={{
                    about: form.menuAbout,
                    contact: form.menuContact,
                    blog: form.menuBlog,
                  }}
                  onChange={(next) => set({ navItems: next })}
                />
              </View>
                </>
              )}

              {tab === "product" && (
                <>
              {/* Product gallery */}
              <Text style={styles.sectionLabel}>Product gallery</Text>
              <View style={styles.card}>
                <Text style={styles.hint}>
                  How a product&apos;s photos are laid out.
                </Text>
                <View style={{ height: 10 }} />
                <ChoiceCards
                  options={[
                    {
                      value: "V1" as const,
                      label: "Thumbs left",
                      diagram: "galleryThumbsLeft",
                    },
                    {
                      value: "V2" as const,
                      label: "Thumbs right",
                      diagram: "galleryThumbsRight",
                    },
                    {
                      value: "V3" as const,
                      label: "Single image",
                      diagram: "gallerySingle",
                    },
                  ]}
                  value={form.pdpGalleryVariant}
                  onChange={(v) => set({ pdpGalleryVariant: v })}
                />
              </View>

              {/* Product description */}
              <Text style={styles.sectionLabel}>Product description</Text>
              <View style={styles.card}>
                <View style={styles.switchRow}>
                  <Text style={styles.fieldLabel}>
                    Show details beside the price
                  </Text>
                  <Toggle
                    value={form.pdpShowInfoSections}
                    onValueChange={(v) => set({ pdpShowInfoSections: v })}
                  />
                </View>
                {/* Says what the OTHER state does, since a switch only
                    labels the state it's in — the two are exclusive, the
                    description can't appear in both places at once. */}
                <Text style={styles.hint}>
                  {form.pdpShowInfoSections
                    ? "Details sit next to the price as expandable sections, and only reviews show below the gallery."
                    : "Details and reviews share tabs below the gallery."}
                </Text>
              </View>

              {/* Related & recently viewed */}
              <Text style={styles.sectionLabel}>Related & recently viewed</Text>
              <View style={styles.card}>
                <Text style={styles.hint}>
                  Shown at the bottom of a product page.
                </Text>
                <View style={{ height: 10 }} />
                <ChoiceCards
                  options={[
                    {
                      value: "STACKED" as const,
                      label: "Own sections",
                      diagram: "stacked",
                    },
                    {
                      value: "TABBED" as const,
                      label: "One with tabs",
                      diagram: "tabs",
                    },
                  ]}
                  value={form.pdpRecommendationsVariant}
                  onChange={(v) => set({ pdpRecommendationsVariant: v })}
                />
              </View>

              <View style={{ height: 20 }} />
                </>
              )}

              {tab === "footer" && (
                <>
              {/* Footer */}
              <Text style={styles.sectionLabel}>Footer</Text>
              <View style={styles.card}>
                <Text style={styles.fieldLabel}>About blurb</Text>
                <TextInput
                  style={[styles.input, styles.multiline]}
                  placeholder="A line about your store."
                  placeholderTextColor={Colors.placeholder}
                  value={form.footerBlurb}
                  onChangeText={(v) => set({ footerBlurb: v })}
                  multiline
                />
                <View style={styles.switchRow}>
                  <Text style={styles.fieldLabel}>Newsletter signup</Text>
                  <Toggle
                    value={form.newsletterEnabled}
                    onValueChange={(v) => set({ newsletterEnabled: v })}
                  />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Newsletter title, e.g. Stay in the loop"
                  placeholderTextColor={Colors.placeholder}
                  value={form.newsletterTitle}
                  onChangeText={(v) => set({ newsletterTitle: v })}
                />
                <TextInput
                  style={[styles.input, styles.multiline]}
                  placeholder="Newsletter description"
                  placeholderTextColor={Colors.placeholder}
                  value={form.newsletterDescription}
                  onChangeText={(v) => set({ newsletterDescription: v })}
                  multiline
                />
              </View>

              {/* Social links */}
              <Text style={styles.sectionLabel}>Social links</Text>
              <View style={styles.card}>
                <Text style={styles.helpText}>
                  Leave a field empty to hide that icon.
                </Text>
                {(
                  [
                    ["Facebook", "socialFacebook", "https://facebook.com/…"],
                    ["Instagram", "socialInstagram", "https://instagram.com/…"],
                    ["Twitter / X", "socialTwitter", "https://x.com/…"],
                    ["LinkedIn", "socialLinkedin", "https://linkedin.com/…"],
                    ["YouTube", "socialYoutube", "https://youtube.com/…"],
                  ] as const
                ).map(([label, key, placeholder]) => (
                  <View key={key}>
                    <Text style={styles.fieldLabel}>{label}</Text>
                    <TextInput
                      style={styles.input}
                      placeholder={placeholder}
                      placeholderTextColor={Colors.placeholder}
                      value={form[key]}
                      onChangeText={(v) =>
                        set({ [key]: v } as Partial<FormState>)
                      }
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                    />
                  </View>
                ))}
              </View>

              {/* WhatsApp + contact details */}
              <Text style={styles.sectionLabel}>Contact</Text>
              <View style={styles.card}>
                <View style={styles.switchRow}>
                  <Text style={styles.fieldLabel}>WhatsApp button</Text>
                  <Toggle
                    value={form.footerWhatsappEnabled}
                    onValueChange={(v) => set({ footerWhatsappEnabled: v })}
                  />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="WhatsApp number, e.g. +2348012345678"
                  placeholderTextColor={Colors.placeholder}
                  value={form.footerWhatsappPhone}
                  onChangeText={(v) => set({ footerWhatsappPhone: v })}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="phone-pad"
                />

                <Text style={styles.fieldLabel}>Contact heading</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Contact"
                  placeholderTextColor={Colors.placeholder}
                  value={form.footerContactsTitle}
                  onChangeText={(v) => set({ footerContactsTitle: v })}
                />

                <Text style={styles.fieldLabel}>Address / contact lines</Text>
                <Text style={styles.helpText}>
                  One per line — address, phone, email.
                </Text>
                {form.footerContactsLines.map((line, i) => (
                  <View key={i} style={styles.lineRow}>
                    <TextInput
                      style={[styles.input, styles.lineInput]}
                      placeholder="e.g. 12 Adeola Odeku St, Lagos"
                      placeholderTextColor={Colors.placeholder}
                      value={line}
                      onChangeText={(v) => {
                        const next = [...form.footerContactsLines];
                        next[i] = v;
                        set({ footerContactsLines: next });
                      }}
                    />
                    <Pressable
                      hitSlop={8}
                      onPress={() =>
                        set({
                          footerContactsLines: form.footerContactsLines.filter(
                            (_, idx) => idx !== i,
                          ),
                        })
                      }
                    >
                      <Feather name="x" size={18} color={Colors.error} />
                    </Pressable>
                  </View>
                ))}
                <Pressable
                  style={styles.addLineBtn}
                  onPress={() =>
                    set({
                      footerContactsLines: [...form.footerContactsLines, ""],
                    })
                  }
                >
                  <Feather name="plus" size={16} color={Colors.primary} />
                  <Text style={styles.addLineText}>Add line</Text>
                </Pressable>
              </View>

              {/* SEO */}
              <Text style={styles.sectionLabel}>Search & sharing (SEO)</Text>
              <View style={styles.card}>
                <Text style={styles.fieldLabel}>Site title</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Your Store — tagline"
                  placeholderTextColor={Colors.placeholder}
                  value={form.seoTitle}
                  onChangeText={(v) => set({ seoTitle: v })}
                />
                <Text style={styles.fieldLabel}>Site description</Text>
                <TextInput
                  style={[styles.input, styles.multiline]}
                  placeholder="What your store sells, in a sentence or two."
                  placeholderTextColor={Colors.placeholder}
                  value={form.seoDescription}
                  onChangeText={(v) => set({ seoDescription: v })}
                  multiline
                />

                <View style={styles.logoRow}>
                  <View style={styles.logoBox}>
                    {form.ogImageUrl ? (
                      <Image
                        source={{ uri: form.ogImageUrl }}
                        style={styles.logoImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <Feather name="share-2" size={16} color={Colors.border} />
                    )}
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.fieldLabel}>Share image</Text>
                    <Text style={styles.hint}>
                      Shown when your site is shared on WhatsApp or socials.
                    </Text>
                  </View>
                  <Pressable
                    style={styles.smallBtn}
                    onPress={() => pickImage("ogImageUrl")}
                  >
                    <Text style={styles.smallBtnText}>
                      {form.ogImageUrl ? "Change" : "Upload"}
                    </Text>
                  </Pressable>
                </View>
              </View>
                </>
              )}

              <View style={{ height: 20 }} />
            </KeyboardAwareScrollView>

            {/* Brand color sheet */}
            <SheetModal
              visible={colorSheetOpen}
              onClose={() => setColorSheetOpen(false)}
              padded={false}
              keyboardAvoiding
            >
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Brand color</Text>
                <Pressable onPress={() => setColorSheetOpen(false)} hitSlop={8}>
                  <Feather name="x" size={22} color={Colors.placeholder} />
                </Pressable>
              </View>
              <View style={styles.sheetBody}>
                <Text style={styles.fieldLabel}>Popular colors</Text>
                <View style={styles.swatchRow}>
                  {BRAND_COLOR_PRESETS.map((c) => (
                    <Pressable
                      key={c}
                      style={[
                        styles.swatch,
                        { backgroundColor: c },
                        form.brandColor.toLowerCase() === c.toLowerCase() &&
                          styles.swatchActive,
                      ]}
                      onPress={() => set({ brandColor: c })}
                    />
                  ))}
                </View>

                <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
                  Or pick your own
                </Text>
                <HueShadePicker onPick={(hex) => set({ brandColor: hex })} />

                <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
                  Exact color code
                </Text>
                <View style={styles.colorInputRow}>
                  <View
                    style={[
                      styles.swatch,
                      {
                        backgroundColor: /^#[0-9a-fA-F]{6}$/.test(
                          form.brandColor,
                        )
                          ? form.brandColor
                          : Colors.border,
                      },
                    ]}
                  />
                  <TextInput
                    style={[styles.input, styles.flex]}
                    placeholder="#4F46E5"
                    placeholderTextColor={Colors.placeholder}
                    value={form.brandColor}
                    onChangeText={(v) => set({ brandColor: v.trim() })}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>

                <View style={{ height: 8 }} />
                <Pressable
                  style={styles.doneBtn}
                  onPress={() => setColorSheetOpen(false)}
                >
                  <Text style={styles.doneBtnText}>Done</Text>
                </Pressable>
                <View style={{ height: 20 }} />
              </View>
            </SheetModal>

            {/* Actions */}
            <View style={styles.footerBar}>
              {/* Nothing unsaved, but a draft exists: there's nothing
                  for Save draft to do right now (it's already saved),
                  so the same slot offers Preview draft instead — the
                  thing actually worth doing with a saved-but-unpublished
                  draft. The moment an edit makes it dirty again, Save
                  draft comes back, since previewing a draft that's
                  about to change under it isn't useful. */}
              {!dirty && themeStatus?.hasDraftChanges ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.saveBtn,
                    styles.saveBtnRow,
                    previewToken.isPending && styles.btnDisabled,
                    pressed && { opacity: 0.85 },
                  ]}
                  onPress={handlePreviewDraft}
                  disabled={previewToken.isPending}
                >
                  {previewToken.isPending ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <>
                      <Feather name="eye" size={15} color={Colors.primary} />
                      <Text style={styles.saveBtnText}>Preview draft</Text>
                    </>
                  )}
                </Pressable>
              ) : (
                <Pressable
                  style={({ pressed }) => [
                    styles.saveBtn,
                    (!dirty || busy) && styles.btnDisabled,
                    pressed && { opacity: 0.85 },
                  ]}
                  onPress={handleSave}
                  disabled={!dirty || busy}
                >
                  {save.isPending ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <Text style={styles.saveBtnText}>Save draft</Text>
                  )}
                </Pressable>
              )}
              <Pressable
                style={({ pressed }) => [
                  styles.publishBtn,
                  busy && styles.btnDisabled,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={handlePublish}
                disabled={busy}
              >
                {publish.isPending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Feather name="upload-cloud" size={16} color="#fff" />
                    <Text style={styles.publishBtnText}>Publish</Text>
                  </>
                )}
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        )}
      </View>

      <MediaPickerSheet
        open={pickerField !== null}
        onClose={() => setPickerField(null)}
        onSelect={handlePicked}
        title={
          pickerField === "logoUrl"
            ? "Store logo"
            : pickerField === "ogImageUrl"
              ? "Share image"
              : "Hero photo"
        }
      />
    </SafeAreaView>
  );
}

export function CustomiserLiteScreen() {
  return (
    <PermissionScreenGate anyOf={["stores.update"]} name="Website Editing">
      <CustomiserLiteInner />
    </PermissionScreenGate>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  flex: { flex: 1 },
  loading: { paddingVertical: 48, alignItems: "center" },
  content: { paddingHorizontal: 16, paddingBottom: 16 },
  tabsWrapper: { paddingTop: 12, paddingBottom: 4 },
  statusCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginTop: 4,
  },
  statusTopRow: { flexDirection: "row", alignItems: "center" },
  statusLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusTitle: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  draftBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: Colors.warningLight,
    borderRadius: 8,
  },
  draftBadgeText: { fontSize: 11, fontWeight: "600", color: Colors.warning },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 18,
    marginBottom: 8,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    padding: 14,
    gap: 6,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  helpText: {
    fontSize: 12,
    color: Colors.placeholder,
    marginBottom: 8,
  },
  lineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  lineInput: { flex: 1 },
  addLineBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
  },
  addLineText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primary,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    marginTop: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  multiline: { minHeight: 64, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: 10 },
  imagePicker: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 6,
  },
  heroImage: { width: "100%", height: 140 },
  imagePlaceholder: {
    width: "100%",
    height: 140,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  imageOverlay: {
    position: "absolute",
    bottom: 8,
    right: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  imageOverlayText: { fontSize: 12, fontWeight: "600", color: "#fff" },
  divider: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginVertical: 4,
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    gap: 2,
  },
  sectionInfo: { flex: 1, minWidth: 0, paddingRight: 6 },
  sectionName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  sectionNameOff: { color: Colors.placeholder },
  sectionSub: { fontSize: 11, color: Colors.placeholder, marginTop: 1 },
  arrowBtn: { padding: 4 },
  // No transform here: Toggle already scales itself, and a second scale
  // would compound into a visibly smaller switch than the rest.
  sectionSwitch: {
    marginLeft: 6,
  },
  sectionEdit: { paddingBottom: 10, gap: 4 },
  presentationBlock: { gap: 6, paddingVertical: 4 },
  swatchRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  sheetTitle: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  sheetBody: { paddingHorizontal: 20, paddingTop: 12, gap: 6 },
  doneBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  doneBtnText: { fontSize: 15, fontWeight: "600", color: "#fff" },
  swatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "transparent",
  },
  swatchActive: { borderColor: Colors.foreground },
  colorInputRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  visitBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.card,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  visitBtnText: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logoImg: { width: "100%", height: "100%" },
  hint: { fontSize: 11, color: Colors.placeholder, marginTop: 2 },
  smallBtn: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  smallBtnText: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  footerBar: {
    flexDirection: "row",
    gap: 10,
    padding: 16,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    backgroundColor: Colors.background,
  },
  saveBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: { fontSize: 15, fontWeight: "600", color: Colors.primary },
  saveBtnRow: { flexDirection: "row", gap: 8 },
  publishBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  publishBtnText: { fontSize: 15, fontWeight: "600", color: "#fff" },
  btnDisabled: { opacity: 0.5 },
});
