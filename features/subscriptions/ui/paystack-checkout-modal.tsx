import { useRef, useState } from "react";
import { Modal, View, Text, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

const ADMIN_URL = process.env.EXPO_PUBLIC_ADMIN_URL;

// The WebView only ever needs to load our own /mobile-checkout page —
// Paystack's inline.js renders its own UI as an iframe inside that page,
// which originWhitelist doesn't affect (it only governs the WebView's own
// top-level navigation). Scoping this to our origin is defense in depth:
// even if something tried to navigate the WebView itself elsewhere, it
// can't. This is also why forging a postMessage from here can't actually
// grant a subscription — success/cancel/error just tell the app "check
// with your backend", and the backend re-verifies the reference directly
// with Paystack's API (see SubscriptionPaymentService.verifyAndConfirm)
// before confirming anything.
const ALLOWED_ORIGINS = ADMIN_URL ? [`${ADMIN_URL}/*`] : [];

type CheckoutMessage =
  | { type: "success"; reference: string }
  | { type: "cancel" }
  | { type: "error"; message: string };

type Props = {
  visible: boolean;
  accessCode: string | null;
  reference: string | null;
  onClose: () => void;
  onSuccess: (reference: string) => void;
};

export function PaystackCheckoutModal({
  visible,
  accessCode,
  reference,
  onClose,
  onSuccess,
}: Props) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const resolvedRef = useRef(false);
  const insets = useSafeAreaInsets();

  const handleClose = () => {
    resolvedRef.current = false;
    setLoading(true);
    setLoadError(false);
    onClose();
  };

  // Network-level failures (server unreachable, DNS, timeout) fire here
  // rather than through the page's own JS — the page never loads far
  // enough to run any callback, so this is the only hook we have for it.
  const handleLoadError = () => {
    setLoading(false);
    setLoadError(true);
  };

  const handleRetry = () => {
    setLoadError(false);
    setLoading(true);
    setRetryKey((k) => k + 1);
  };

  // The admin web app hosts a public /mobile-checkout page that runs
  // Paystack's real inline.js SDK and relays its actual onSuccess /
  // onCancel / onError callbacks here via postMessage — real, documented
  // signals instead of inferring outcomes from WebView navigation or
  // window.close(), which proved unreliable against Paystack's hosted
  // checkout page.
  const handleMessage = (event: WebViewMessageEvent) => {
    if (resolvedRef.current) return;

    // Belt-and-suspenders: only trust postMessage from our own checkout
    // page. The real trust boundary is server-side (the backend
    // re-verifies with Paystack directly on "success"), so this can't be
    // bypassed to actually grant anything — it just avoids acting on a
    // message from an unexpected page at all.
    if (ADMIN_URL && !event.nativeEvent.url.startsWith(ADMIN_URL)) return;

    let payload: CheckoutMessage;
    try {
      payload = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }

    if (payload.type === "success") {
      resolvedRef.current = true;
      onSuccess(payload.reference);
    } else if (payload.type === "cancel") {
      resolvedRef.current = true;
      handleClose();
    } else if (payload.type === "error") {
      resolvedRef.current = true;
      handleClose();
    }
  };

  if (!accessCode || !reference || !ADMIN_URL) return null;

  const checkoutUrl = `${ADMIN_URL}/mobile-checkout?accessCode=${encodeURIComponent(accessCode)}&reference=${encodeURIComponent(reference)}`;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <View style={styles.safe}>
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <Pressable onPress={handleClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.foreground} />
          </Pressable>
        </View>

        <View style={[styles.webviewWrap, { paddingBottom: insets.bottom }]}>
          {loadError ? (
            <View style={styles.loadingOverlay}>
              <Feather name="wifi-off" size={32} color={Colors.foregroundMuted} />
              <Text style={styles.errorTitle}>Couldn't reach checkout</Text>
              <Text style={styles.errorSubtitle}>
                This could be your connection or a temporary issue on our end.
                Please try again in a moment.
              </Text>
              <Pressable
                style={({ pressed }) => [styles.retryBtn, pressed && { opacity: 0.85 }]}
                onPress={handleRetry}
              >
                <Text style={styles.retryBtnText}>Try again</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <WebView
                key={`${accessCode}-${retryKey}`}
                source={{ uri: checkoutUrl }}
                onLoadEnd={() => setLoading(false)}
                onError={handleLoadError}
                onHttpError={handleLoadError}
                onMessage={handleMessage}
                startInLoadingState
                javaScriptEnabled
                domStorageEnabled
                thirdPartyCookiesEnabled
                sharedCookiesEnabled
                originWhitelist={ALLOWED_ORIGINS}
              />

              {loading && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color={Colors.primary} />
                </View>
              )}
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.card },
  header: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  webviewWrap: { flex: 1 },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
    paddingHorizontal: 32,
    gap: 4,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    marginTop: 12,
  },
  errorSubtitle: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    textAlign: "center",
  },
  retryBtn: {
    marginTop: 16,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  retryBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
});
