import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  useWindowDimensions,
  TextInput,
  Image,
} from "react-native";
import { useState, useCallback, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useStoreTax } from "@/features/billing/invoices/hooks/use-taxes";
import { usePOSVariantSearch } from "@/features/pos/hooks/use-pos-variant-search";
import { usePOSContext } from "@/shared/providers/pos-provider";
import { POSCartItem } from "./pos-cart-item";
import { POSCustomItemSheet } from "./pos-custom-item-sheet";
import { POSDiscountSheet } from "./pos-discount-sheet";
import { POSSearchSheet } from "./pos-search-sheet";
import { POSCheckoutSheet } from "./pos-checkout-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { usePOSBarcodeLookup } from "@/features/products/hooks/use-barcode-lookup";
import { BarcodeScannerSheet } from "@/features/products/ui/barcode-scanner-sheet";

export type CartItem = {
  id: string;
  type: "variant" | "custom";
  name: string;
  variantTitle?: string | null;
  sku?: string | null;
  imageUrl?: string | null;
  unitPrice: number;
  quantity: number;
  available: number;
};

export type DiscountLine = {
  id: string;
  label: string;
  amount: number;
};

type PaymentMethod = "cash" | "pos_machine" | "bank_transfer";

function generateId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const PAYMENT_METHODS: { key: PaymentMethod; label: string; icon: string }[] = [
  { key: "cash", label: "Cash", icon: "cash-outline" },
  { key: "pos_machine", label: "POS Machine", icon: "card-outline" },
  {
    key: "bank_transfer",
    label: "Transfer",
    icon: "phone-portrait-outline",
  },
];

export function POSCheckoutScreen() {
  const { activeStoreId } = useStoreScope();
  const { locationId, setCartCount } = usePOSContext();

  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isTablet = width >= 768;
  const axios = useAxiosAuth();

  const barcodeLookup = usePOSBarcodeLookup();
  const { applyTax, taxLabel, rateBps } = useStoreTax(activeStoreId);

  const tabBarHeight = 52 + 12 + (insets.bottom > 0 ? insets.bottom : 16) + 8;

  // Tablet search state
  const [tabletSearch, setTabletSearch] = useState("");
  const { variants, isLoading: variantsLoading } = usePOSVariantSearch(
    isTablet && activeStoreId ? activeStoreId : null,
    isTablet && locationId ? locationId : null,
  );

  // Width changes
  const leftWidth = width - 380; // ← slightly wider right panel
  const NUM_COLS = 4;
  const GRID_PADDING = 12;
  const GRID_GAP = 10;
  const cardWidth =
    (leftWidth - GRID_PADDING * 2 - GRID_GAP * (NUM_COLS - 1)) / NUM_COLS;

  const [cart, setCart] = useState<CartItem[]>([]);
  const [discounts, setDiscounts] = useState<DiscountLine[]>([]);
  const [vatEnabled, setVatEnabled] = useState(true);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [customItemOpen, setCustomItemOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  // Tablet inline checkout state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [note, setNote] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const hasVat = rateBps > 0;
  const priceFn = useCallback((price: number) => price, []);

  // ── Cart operations ──────────────────────────────────────────

  const addVariantToCart = useCallback(
    (variant: {
      id: string;
      productName: string | null;
      title: string | null;
      sku: string | null;
      imageUrl?: string | null;
      suggestedUnitPrice: number | null;
      available: number;
    }) => {
      if (variant.available === 0) {
        Alert.alert(
          "Out of stock",
          `${variant.productName ?? "This item"} · ${variant.title} is out of stock at this location.`,
        );
        return;
      }

      setCart((prev) => {
        const existing = prev.find(
          (i) => i.id === variant.id && i.type === "variant",
        );
        if (existing) {
          if (existing.quantity >= variant.available) {
            Alert.alert(
              "Not enough stock",
              `Only ${variant.available} available at this location.`,
            );
            return prev;
          }
          return prev.map((i) =>
            i.id === variant.id && i.type === "variant"
              ? { ...i, quantity: i.quantity + 1 }
              : i,
          );
        }
        return [
          ...prev,
          {
            id: variant.id,
            type: "variant",
            name: variant.productName ?? "Product",
            variantTitle: variant.title,
            sku: variant.sku,
            imageUrl: variant.imageUrl,
            unitPrice: Number(variant.suggestedUnitPrice ?? 0),
            quantity: 1,
            available: variant.available,
          },
        ];
      });
    },
    [],
  );

  const addCustomItem = useCallback((name: string, price: number) => {
    setCart((prev) => [
      ...prev,
      {
        id: generateId(),
        type: "custom",
        name,
        unitPrice: price,
        quantity: 1,
        available: 999,
      },
    ]);
  }, []);

  const updateQuantity = useCallback(
    (id: string, type: CartItem["type"], delta: number) => {
      setCart((prev) =>
        prev
          .map((i) => {
            if (i.id === id && i.type === type) {
              const newQty = Math.max(0, i.quantity + delta);
              if (delta > 0 && i.type === "variant" && newQty > i.available) {
                Alert.alert(
                  "Not enough stock",
                  `Only ${i.available} available at this location.`,
                );
                return i;
              }
              return { ...i, quantity: newQty };
            }
            return i;
          })
          .filter((i) => i.quantity > 0),
      );
    },
    [],
  );

  const removeItem = useCallback((id: string, type: CartItem["type"]) => {
    setCart((prev) => prev.filter((i) => !(i.id === id && i.type === type)));
  }, []);

  const addDiscount = useCallback((label: string, amount: number) => {
    setDiscounts((prev) => [...prev, { id: generateId(), label, amount }]);
  }, []);

  const removeDiscount = useCallback((id: string) => {
    setDiscounts((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const clearCart = () => {
    setCart([]);
    setDiscounts([]);
    setCustomerName("");
    setCustomerPhone("");
    setNote("");
    setPaymentMethod("cash");
    setCheckoutError(null);
  };

  // After cart state:
  useEffect(() => {
    setCartCount(cart.length);
  }, [cart.length]);

  // ── Barcode scan ──────────────────────────────────────────────

  const handleScanned = async (value: string) => {
    setScannerOpen(false);
    try {
      const variant = await barcodeLookup.mutateAsync(value);
      if (!variant.isActive) {
        Alert.alert("Inactive", "This variant is not active");
        return;
      }
      addVariantToCart({
        id: variant.id,
        productName: variant.productName,
        title: variant.title,
        sku: variant.sku,
        imageUrl: null,
        suggestedUnitPrice: variant.suggestedUnitPrice,
        available: variant.available,
      });
    } catch {
      Alert.alert("Not found", "No product found for this barcode");
    }
  };

  // ── Totals ────────────────────────────────────────────────────

  const variantSubtotal = cart
    .filter((i) => i.type === "variant")
    .reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const customSubtotal = cart
    .filter((i) => i.type === "custom")
    .reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const subtotal = variantSubtotal + customSubtotal;
  const totalDiscount = discounts.reduce((sum, d) => sum + d.amount, 0);
  const netVariantPreTax = Math.max(variantSubtotal - totalDiscount, 0);
  const vatAmount =
    vatEnabled && hasVat ? Math.round(netVariantPreTax * (rateBps / 10000)) : 0;
  const total = netVariantPreTax + customSubtotal + vatAmount;

  const formatMoney = (amount: number) =>
    `₦${amount.toLocaleString("en-NG", { minimumFractionDigits: 0 })}`;

  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const stockIssues = cart
    .filter((i) => i.type === "variant" && i.quantity > i.available)
    .map((i) => ({
      name: `${i.name}${i.variantTitle ? ` · ${i.variantTitle}` : ""}`,
      needed: i.quantity,
      available: i.available,
    }));

  const hasStockIssues = stockIssues.length > 0;

  // ── Tablet inline checkout ─────────────────────────────────────

  const handleTabletCheckout = async () => {
    if (!activeStoreId) {
      setCheckoutError("No store selected");
      return;
    }
    if (!locationId) {
      setCheckoutError("No location selected — open POS settings");
      return;
    }
    if (hasStockIssues) {
      Alert.alert(
        "Stock issue",
        stockIssues
          .map(
            (i) => `${i.name}: need ${i.needed}, only ${i.available} available`,
          )
          .join("\n"),
      );
      return;
    }

    setCheckoutLoading(true);
    setCheckoutError(null);

    try {
      const res = await axios.post("/api/orders/pos-checkout", {
        storeId: activeStoreId,
        currency: "NGN",
        originInventoryLocationId: locationId,
        applyVat: vatEnabled,
        items: cart
          .filter((i) => i.type === "variant")
          .map((i) => ({
            variantId: i.id,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
          })),
        customItems: cart
          .filter((i) => i.type === "custom")
          .map((i) => ({
            name: i.name,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
          })),
        discounts,
        paymentMethod,
        customer:
          customerName.trim() || customerPhone.trim()
            ? { name: customerName.trim(), phone: customerPhone.trim() }
            : null,
        note: note.trim() || null,
      });

      const { orderNumber, totalMajor, receiptNumber } =
        res.data.data ?? res.data;

      Alert.alert(
        "Sale complete!",
        `${formatMoney(totalMajor)} received via ${
          PAYMENT_METHODS.find((m) => m.key === paymentMethod)?.label
        }\nOrder: #${orderNumber}${receiptNumber ? `\nReceipt: ${receiptNumber}` : ""}`,
        [{ text: "Done", onPress: clearCart }],
      );
    } catch (e: any) {
      setCheckoutError(
        e?.response?.data?.message ?? e?.message ?? "Checkout failed",
      );
    } finally {
      setCheckoutLoading(false);
    }
  };

  // ── Shared UI pieces ──────────────────────────────────────────

  const SearchBar = (
    <View style={styles.searchRow}>
      <Pressable
        style={styles.searchBox}
        onPress={() => (isTablet ? null : setSearchOpen(true))}
      >
        <Ionicons name="search-outline" size={16} color={Colors.placeholder} />
        {isTablet ? (
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            placeholderTextColor={Colors.placeholder}
            value={tabletSearch}
            onChangeText={setTabletSearch}
            autoCapitalize="none"
          />
        ) : (
          <Text style={styles.searchPlaceholder}>Search products...</Text>
        )}
        {(barcodeLookup.isPending || variantsLoading) && (
          <ActivityIndicator size="small" color={Colors.primary} />
        )}
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.scanBtn, pressed && { opacity: 0.7 }]}
        onPress={() => setScannerOpen(true)}
      >
        <Ionicons name="barcode-outline" size={22} color={Colors.primary} />
      </Pressable>

      {hasVat && (
        <Pressable
          style={({ pressed }) => [
            styles.vatToggle,
            vatEnabled && styles.vatToggleActive,
            pressed && { opacity: 0.8 },
          ]}
          onPress={() => {
            if (cart.length > 0) {
              Alert.alert(
                "Change VAT?",
                "This will clear your cart since prices will change.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Clear & change",
                    style: "destructive",
                    onPress: () => {
                      clearCart();
                      setVatEnabled((v) => !v);
                    },
                  },
                ],
              );
            } else {
              setVatEnabled((v) => !v);
            }
          }}
        >
          <Text
            style={[
              styles.vatToggleText,
              vatEnabled && styles.vatToggleTextActive,
            ]}
          >
            VAT
          </Text>
        </Pressable>
      )}

      {__DEV__ && (
        <Pressable
          style={({ pressed }) => [styles.scanBtn, pressed && { opacity: 0.7 }]}
          onPress={() => handleScanned("019BDB-VAR-B647A1")}
        >
          <Ionicons name="bug-outline" size={22} color={Colors.primary} />
        </Pressable>
      )}
    </View>
  );

  const CartSection = (
    <>
      {cart.length > 0 && (
        <View style={styles.cartHeader}>
          <Text style={styles.cartLabel}>
            Cart — {itemCount} item{itemCount !== 1 ? "s" : ""}
          </Text>
          <Pressable
            onPress={() =>
              Alert.alert("Clear cart", "Remove all items?", [
                { text: "Cancel", style: "cancel" },
                { text: "Clear", style: "destructive", onPress: clearCart },
              ])
            }
          >
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        </View>
      )}
      {cart.map((item) => (
        <View key={`${item.type}-${item.id}`} style={styles.sidebarCartItem}>
          {/* Name + variant */}
          <View style={styles.sidebarCartInfo}>
            <Text style={styles.sidebarCartName} numberOfLines={2}>
              {item.name}
              {item.variantTitle ? ` · ${item.variantTitle}` : ""}
              {item.type === "custom" && (
                <Text style={styles.sidebarCartCustom}> (custom)</Text>
              )}
            </Text>
            <Text style={styles.sidebarCartUnit}>
              {formatMoney(item.unitPrice)}
              {item.type === "variant" ? " (excl. VAT)" : ""}
            </Text>
          </View>

          {/* Qty controls + total + remove */}
          <View style={styles.sidebarCartActions}>
            <View style={styles.sidebarQtyRow}>
              <Pressable
                style={styles.sidebarQtyBtn}
                onPress={() => updateQuantity(item.id, item.type, -1)}
                hitSlop={4}
              >
                <Ionicons name="remove" size={14} color={Colors.foreground} />
              </Pressable>
              <Text style={styles.sidebarQty}>{item.quantity}</Text>
              <Pressable
                style={styles.sidebarQtyBtn}
                onPress={() => updateQuantity(item.id, item.type, 1)}
                hitSlop={4}
              >
                <Ionicons name="add" size={14} color={Colors.foreground} />
              </Pressable>
            </View>
            <Text style={styles.sidebarLineTotal}>
              {formatMoney(item.unitPrice * item.quantity)}
            </Text>
            <Pressable
              onPress={() => removeItem(item.id, item.type)}
              hitSlop={8}
            >
              <Ionicons
                name="trash-outline"
                size={15}
                color={Colors.placeholder}
              />
            </Pressable>
          </View>
        </View>
      ))}
      {discounts.map((d) => (
        <View key={d.id} style={styles.discountRow}>
          <Ionicons name="pricetag-outline" size={14} color={Colors.error} />
          <Text style={styles.discountLabel}>{d.label}</Text>
          <Text style={styles.discountAmount}>−{formatMoney(d.amount)}</Text>
          <Pressable onPress={() => removeDiscount(d.id)} hitSlop={8}>
            <Ionicons
              name="trash-outline"
              size={16}
              color={Colors.placeholder}
            />
          </Pressable>
        </View>
      ))}
    </>
  );

  const AddButtons = (
    <View style={styles.addButtons}>
      <Pressable
        style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.8 }]}
        onPress={() => setCustomItemOpen(true)}
      >
        <Ionicons name="add-outline" size={16} color={Colors.foreground} />
        <Text style={styles.addBtnText}>Custom item</Text>
      </Pressable>
      <Pressable
        style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.8 }]}
        onPress={() => setDiscountOpen(true)}
      >
        <Ionicons name="pricetag-outline" size={16} color={Colors.foreground} />
        <Text style={styles.addBtnText}>Discount</Text>
      </Pressable>
    </View>
  );

  const TotalsSection = (
    <View style={styles.totals}>
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Subtotal</Text>
        <Text style={styles.totalValue}>{formatMoney(subtotal)}</Text>
      </View>
      {totalDiscount > 0 && (
        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { color: Colors.error }]}>
            Discount
          </Text>
          <Text style={[styles.totalValue, { color: Colors.error }]}>
            −{formatMoney(totalDiscount)}
          </Text>
        </View>
      )}
      {totalDiscount > 0 && vatEnabled && vatAmount > 0 && (
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Net</Text>
          <Text style={styles.totalValue}>
            {formatMoney(netVariantPreTax + customSubtotal)}
          </Text>
        </View>
      )}
      {vatEnabled && vatAmount > 0 && (
        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { color: Colors.primary }]}>
            {taxLabel ?? "VAT"}
          </Text>
          <Text style={[styles.totalValue, { color: Colors.primary }]}>
            +{formatMoney(vatAmount)}
          </Text>
        </View>
      )}
      <View style={[styles.totalRow, styles.grandTotal]}>
        <Text style={styles.grandTotalLabel}>Total</Text>
        <Text style={styles.grandTotalValue}>{formatMoney(total)}</Text>
      </View>
    </View>
  );

  // ── Tablet layout ──────────────────────────────────────────────

  if (isTablet) {
    const filteredVariants = tabletSearch.trim()
      ? variants.filter((v) => {
          const q = tabletSearch.toLowerCase();
          return (
            v.productName?.toLowerCase().includes(q) ||
            v.title?.toLowerCase().includes(q) ||
            v.sku?.toLowerCase().includes(q)
          );
        })
      : variants;

    return (
      <View style={styles.tabletContainer}>
        {/* ── Left: search + product grid ── */}
        <View style={styles.tabletLeft}>
          {SearchBar}

          {hasVat && vatEnabled && (
            <View style={styles.vatBanner}>
              <Ionicons
                name="information-circle-outline"
                size={13}
                color={Colors.primary}
              />
              <Text style={styles.vatBannerText}>
                {taxLabel ?? "VAT"} applied after discount
              </Text>
            </View>
          )}

          <ScrollView
            style={styles.tabletGridScroll}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              padding: GRID_PADDING,
              paddingBottom: tabBarHeight + 16,
              flexGrow: 1,
            }}
          >
            {!locationId ? (
              <View style={styles.emptyCart}>
                <Ionicons
                  name="location-outline"
                  size={48}
                  color={Colors.border}
                />
                <Text style={styles.emptyText}>No location selected</Text>
                <Text style={styles.emptySubtext}>
                  Open POS settings to select a location
                </Text>
              </View>
            ) : filteredVariants.length === 0 ? (
              <View style={styles.emptyCart}>
                <Ionicons name="cube-outline" size={48} color={Colors.border} />
                <Text style={styles.emptyText}>No products found</Text>
                <Text style={styles.emptySubtext}>Try a different search</Text>
              </View>
            ) : (
              <View style={styles.tabletGrid}>
                {filteredVariants.map((v) => (
                  <Pressable
                    key={v.id}
                    style={({ pressed }) => [
                      styles.tabletGridCard,
                      { width: cardWidth },
                      pressed && { opacity: 0.85 },
                      v.available === 0 && styles.tabletGridCardOut,
                    ]}
                    onPress={() =>
                      addVariantToCart({
                        id: v.id,
                        productName: v.productName,
                        title: v.title,
                        sku: v.sku,
                        imageUrl: v.imageUrl,
                        suggestedUnitPrice: v.suggestedUnitPrice,
                        available: v.available,
                      })
                    }
                  >
                    {/* Image — square */}
                    <View
                      style={[styles.tabletCardImage, { height: cardWidth }]}
                    >
                      {v.imageUrl ? (
                        <Image
                          source={{ uri: v.imageUrl }}
                          style={styles.tabletCardImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.tabletCardPlaceholder}>
                          <Ionicons
                            name="cube-outline"
                            size={28}
                            color={Colors.border}
                          />
                        </View>
                      )}
                      {/* Stock badge top right */}
                      <View
                        style={[
                          styles.stockBadge,
                          v.available === 0 && styles.stockBadgeOut,
                          v.available > 0 &&
                            v.available <= 3 &&
                            styles.stockBadgeLow,
                        ]}
                      >
                        <Text
                          style={[
                            styles.stockBadgeText,
                            v.available === 0 && styles.stockBadgeTextOut,
                            v.available > 0 &&
                              v.available <= 3 &&
                              styles.stockBadgeTextLow,
                          ]}
                        >
                          {v.available > 0 ? `${v.available}` : "Out"}
                        </Text>
                      </View>
                    </View>

                    {/* Info below image */}
                    <View style={styles.tabletCardInfo}>
                      {/* Product name + variant stacked */}
                      <View style={styles.tabletCardNames}>
                        <Text
                          style={styles.tabletCardProduct}
                          numberOfLines={1}
                        >
                          {v.productName ?? "Product"}
                        </Text>
                        <Text
                          style={styles.tabletCardVariant}
                          numberOfLines={2}
                        >
                          {v.title}
                        </Text>
                      </View>

                      {/* Price + add button on same row */}
                      <View style={styles.tabletCardBottom}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.tabletCardPrice}>
                            ₦
                            {Number(v.suggestedUnitPrice ?? 0).toLocaleString(
                              "en-NG",
                            )}
                          </Text>
                        </View>
                        <Pressable
                          style={[
                            styles.addCartBtn,
                            v.available === 0 && styles.addCartBtnDisabled,
                          ]}
                          onPress={() =>
                            addVariantToCart({
                              id: v.id,
                              productName: v.productName,
                              title: v.title,
                              sku: v.sku,
                              imageUrl: v.imageUrl,
                              suggestedUnitPrice: v.suggestedUnitPrice,
                              available: v.available,
                            })
                          }
                          disabled={v.available === 0}
                        >
                          <Ionicons
                            name="add"
                            size={16}
                            color={
                              v.available === 0 ? Colors.placeholder : "#fff"
                            }
                          />
                        </Pressable>
                      </View>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </ScrollView>
        </View>

        {/* ── Right: cart + inline checkout ── */}
        <View style={styles.tabletRight}>
          <ScrollView
            style={styles.tabletCartScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: tabBarHeight + 16 }}
          >
            {cart.length === 0 ? (
              <View style={styles.emptyCart}>
                <Ionicons name="cart-outline" size={40} color={Colors.border} />
                <Text style={styles.emptyText}>Cart is empty</Text>
              </View>
            ) : (
              CartSection
            )}

            {AddButtons}

            {cart.length > 0 && (
              <>
                {TotalsSection}

                {/* Payment method */}
                {/* Payment method */}
                <View style={styles.inlineSection}>
                  <Text style={styles.inlineSectionLabel}>Payment method</Text>
                  <View style={styles.paymentRow}>
                    {PAYMENT_METHODS.map((m) => {
                      const isActive = paymentMethod === m.key;
                      return (
                        <Pressable
                          key={m.key}
                          style={({ pressed }) => [
                            styles.payBtn,
                            isActive && styles.payBtnActive,
                            pressed && !isActive && { opacity: 0.7 },
                          ]}
                          onPress={() => setPaymentMethod(m.key)}
                        >
                          <View
                            style={[
                              styles.payBtnIconWrap,
                              isActive && styles.payBtnIconWrapActive,
                            ]}
                          >
                            <Ionicons
                              name={m.icon as any}
                              size={20}
                              color={isActive ? "#fff" : Colors.placeholder}
                            />
                          </View>
                          <Text
                            style={[
                              styles.payBtnText,
                              isActive && styles.payBtnTextActive,
                            ]}
                          >
                            {m.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Customer */}
                <View style={styles.inlineSection}>
                  <Text style={styles.inlineSectionLabel}>
                    Customer <Text style={styles.optional}>(optional)</Text>
                  </Text>
                  <View style={styles.customerFields}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="Name"
                      placeholderTextColor={Colors.placeholder}
                      value={customerName}
                      onChangeText={setCustomerName}
                    />
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="Phone"
                      placeholderTextColor={Colors.placeholder}
                      value={customerPhone}
                      onChangeText={setCustomerPhone}
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>

                {/* Note */}
                <View style={styles.inlineSection}>
                  <Text style={styles.inlineSectionLabel}>
                    Note <Text style={styles.optional}>(optional)</Text>
                  </Text>
                  <TextInput
                    style={[styles.input, styles.noteInput]}
                    placeholder="Any notes for this sale..."
                    placeholderTextColor={Colors.placeholder}
                    value={note}
                    onChangeText={setNote}
                    multiline
                  />
                </View>

                {checkoutError && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{checkoutError}</Text>
                  </View>
                )}

                {/* Checkout button */}
                <Pressable
                  style={({ pressed }) => [
                    styles.checkoutBtn,
                    (hasStockIssues || checkoutLoading) &&
                      styles.checkoutBtnDisabled,
                    pressed &&
                      !hasStockIssues &&
                      !checkoutLoading && { opacity: 0.9 },
                  ]}
                  onPress={handleTabletCheckout}
                  disabled={checkoutLoading || hasStockIssues}
                >
                  {checkoutLoading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Text style={styles.checkoutBtnText}>
                        {hasStockIssues
                          ? `⚠ Stock issue`
                          : `Complete Sale — ${formatMoney(total)}`}
                      </Text>
                      {!hasStockIssues && (
                        <Ionicons
                          name="arrow-forward-outline"
                          size={18}
                          color="#fff"
                        />
                      )}
                    </>
                  )}
                </Pressable>

                <View style={{ height: 8 }} />
              </>
            )}
          </ScrollView>
        </View>

        {/* Sheets */}
        <BarcodeScannerSheet
          open={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onScanned={handleScanned}
          title="Scan Product"
        />

        <POSCustomItemSheet
          open={customItemOpen}
          onClose={() => setCustomItemOpen(false)}
          onAdd={addCustomItem}
        />

        <POSDiscountSheet
          open={discountOpen}
          onClose={() => setDiscountOpen(false)}
          onAdd={addDiscount}
          subtotal={subtotal}
        />
      </View>
    );
  }

  // ── iPhone layout ──────────────────────────────────────────────

  return (
    <View style={styles.container}>
      {SearchBar}

      {hasVat && vatEnabled && (
        <View style={styles.vatBanner}>
          <Ionicons
            name="information-circle-outline"
            size={13}
            color={Colors.primary}
          />
          <Text style={styles.vatBannerText}>
            {taxLabel ?? "VAT"} applied after discount
          </Text>
        </View>
      )}

      <ScrollView
        style={styles.cartScroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: tabBarHeight }}
      >
        {cart.length === 0 && discounts.length === 0 ? (
          <View style={styles.emptyCart}>
            <Ionicons name="cart-outline" size={48} color={Colors.border} />
            <Text style={styles.emptyText}>Cart is empty</Text>
            <Text style={styles.emptySubtext}>
              Search or scan a product to add it
            </Text>
          </View>
        ) : (
          CartSection
        )}
        <View style={{ height: 16 }} />
      </ScrollView>

      {AddButtons}
      {TotalsSection}

      <Pressable
        style={({ pressed }) => [
          styles.checkoutBtn,
          (cart.length === 0 || hasStockIssues) && styles.checkoutBtnDisabled,
          pressed && cart.length > 0 && !hasStockIssues && { opacity: 0.9 },
          { marginBottom: tabBarHeight + 8 },
        ]}
        onPress={() => {
          if (hasStockIssues) {
            Alert.alert(
              "Stock issue",
              stockIssues
                .map(
                  (i) =>
                    `${i.name}: need ${i.needed}, only ${i.available} available`,
                )
                .join("\n"),
            );
            return;
          }
          if (cart.length > 0) setCheckoutOpen(true);
        }}
        disabled={cart.length === 0}
      >
        <Text style={styles.checkoutBtnText}>
          {cart.length === 0
            ? "Add items to checkout"
            : hasStockIssues
              ? `⚠ Stock issue — ${stockIssues.length} item${stockIssues.length > 1 ? "s" : ""}`
              : `Checkout — ${formatMoney(total)}`}
        </Text>
        {cart.length > 0 && !hasStockIssues && (
          <Ionicons name="arrow-forward-outline" size={18} color="#fff" />
        )}
      </Pressable>

      <BarcodeScannerSheet
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={handleScanned}
        title="Scan Product"
      />

      <POSSearchSheet
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={addVariantToCart}
        storeId={activeStoreId}
        priceFn={priceFn}
      />

      <POSCustomItemSheet
        open={customItemOpen}
        onClose={() => setCustomItemOpen(false)}
        onAdd={addCustomItem}
      />

      <POSDiscountSheet
        open={discountOpen}
        onClose={() => setDiscountOpen(false)}
        onAdd={addDiscount}
        subtotal={subtotal}
      />

      <POSCheckoutSheet
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        discounts={discounts}
        subtotal={subtotal}
        totalDiscount={totalDiscount}
        netPreTax={netVariantPreTax + customSubtotal}
        vatAmount={vatAmount}
        total={total}
        vatEnabled={vatEnabled}
        taxLabel={taxLabel}
        storeId={activeStoreId}
        onSuccess={clearCart}
        formatMoney={formatMoney}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // ── iPhone ──
  container: { flex: 1, backgroundColor: Colors.background },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  searchPlaceholder: { flex: 1, fontSize: 14, color: Colors.placeholder },
  scanBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  vatToggle: {
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  vatToggleActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  vatToggleText: { fontSize: 12, fontWeight: "700", color: Colors.placeholder },
  vatToggleTextActive: { color: Colors.primary },
  vatBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: Colors.primaryLight,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  vatBannerText: { fontSize: 12, color: Colors.primary },
  cartScroll: { flex: 1 },
  emptyCart: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 10,
  },
  emptyText: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  emptySubtext: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
  },
  cartHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  cartLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
  },
  clearText: { fontSize: 12, color: Colors.error, fontWeight: "600" },
  discountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    backgroundColor: Colors.errorLight,
  },
  discountLabel: {
    flex: 1,
    fontSize: 13,
    color: Colors.error,
    fontWeight: "500",
  },
  discountAmount: { fontSize: 13, fontWeight: "700", color: Colors.error },
  addButtons: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    backgroundColor: Colors.card,
  },
  addBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  addBtnText: { fontSize: 13, color: Colors.foreground, fontWeight: "500" },
  totals: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    gap: 6,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { fontSize: 13, color: Colors.placeholder },
  totalValue: { fontSize: 13, color: Colors.foreground, fontWeight: "500" },
  grandTotal: {
    paddingTop: 8,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  grandTotalLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.foreground,
  },
  grandTotalValue: { fontSize: 18, fontWeight: "700", color: Colors.primary },
  checkoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    margin: 16,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
  },
  checkoutBtnDisabled: { backgroundColor: Colors.border },
  checkoutBtnText: { fontSize: 16, fontWeight: "700", color: "#fff" },

  // ── Tablet ──
  tabletContainer: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: Colors.background,
  },
  tabletLeft: {
    flex: 1,
    borderRightWidth: 1,
    borderRightColor: Colors.borderFaint,
  },
  tabletRight: { width: 380, backgroundColor: Colors.card },
  tabletGridScroll: { flex: 1 },
  tabletCartScroll: { flex: 1 },
  tabletGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    width: "100%", // ← add this
  },
  tabletGridCard: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    overflow: "hidden",
  },
  tabletGridCardOut: { opacity: 0.5 },
  tabletCardImage: { position: "relative", backgroundColor: Colors.muted },
  tabletCardImg: { width: "100%", height: "100%" },
  tabletCardPlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.muted,
  },
  tabletCardInfo: {
    padding: 8,
    gap: 6,
  },
  tabletCardNames: {
    flex: 1,
    gap: 2,
  },
  tabletCardProduct: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.foreground,
    lineHeight: 17,
  },
  tabletCardVariant: {
    fontSize: 12,
    color: Colors.placeholder,
    lineHeight: 16,
  },
  tabletCardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  tabletCardPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.primary,
    lineHeight: 17,
  },
  tabletCardPriceLabel: {
    fontSize: 10,
    color: Colors.placeholder,
    lineHeight: 13,
  },
  addCartBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  addCartBtnDisabled: {
    backgroundColor: Colors.muted,
  },
  // Stock badge — top right now
  stockBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    backgroundColor: Colors.paidBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  stockBadgeOut: { backgroundColor: Colors.errorLight },
  stockBadgeLow: { backgroundColor: "#FEF3C7" },
  stockBadgeText: { fontSize: 10, fontWeight: "700", color: Colors.paidText },
  stockBadgeTextOut: { color: Colors.error },
  stockBadgeTextLow: { color: "#D97706" },

  // Inline checkout (tablet right panel)
  inlineSection: { paddingHorizontal: 16, paddingTop: 12 },
  inlineSectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  optional: { fontWeight: "400", textTransform: "none", fontSize: 11 },
  paymentRow: { flexDirection: "row", gap: 6 },
  payBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    gap: 6,
  },
  payBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  payBtnText: {
    fontSize: 11,
    color: Colors.placeholder,
    fontWeight: "500",
    textAlign: "center",
  },
  payBtnTextActive: {
    color: "#fff",
    fontWeight: "700",
  },
  payBtnIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 12,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  payBtnIconWrapActive: {
    backgroundColor: Colors.primary,
  },
  customerFields: { flexDirection: "row", gap: 8 },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  noteInput: { height: 72, paddingTop: 10, textAlignVertical: "top" },
  errorBox: {
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },

  sidebarCartItem: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    gap: 6,
  },
  sidebarCartInfo: {
    gap: 2,
  },
  sidebarCartName: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
    lineHeight: 18,
  },
  sidebarCartCustom: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: "400",
  },
  sidebarCartUnit: {
    fontSize: 11,
    color: Colors.placeholder,
  },
  sidebarCartActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sidebarQtyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sidebarQtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  sidebarQty: {
    fontSize: 13,
    fontWeight: "600",
    minWidth: 20,
    textAlign: "center",
    color: Colors.foreground,
  },
  sidebarLineTotal: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: Colors.foreground,
    textAlign: "right",
  },
});
