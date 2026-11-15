import { useSyncExternalStore } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type AlertButton,
} from "react-native";

type PendingAlert = { title: string; message?: string; buttons: AlertButton[] };

let queue: PendingAlert[] = [];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setQueue(next: PendingAlert[]) {
  queue = next;
  listeners.forEach((listener) => listener());
}

/**
 * react-native-web's Alert.alert does nothing, so on the web (the public
 * demo) every confirm and error message in the app went silent: Delete
 * asked nothing and did nothing. On the web this sends Alert.alert to
 * WebAlertHost instead. Call once, before the first render.
 */
export function installWebAlert() {
  if (Platform.OS !== "web") return;
  Alert.alert = (title, message, buttons) => {
    setQueue([
      ...queue,
      {
        title,
        message,
        buttons: buttons?.length ? buttons : [{ text: "OK" }],
      },
    ]);
  };
}

/**
 * The alerts installWebAlert collects, drawn as an iPhone draws them: the
 * system font and blue, Cancel in bold (left of two buttons, last of
 * more), destructive in red. One at a time, in order. Mount once at the
 * root; it renders nothing on a phone.
 */
export function WebAlertHost() {
  const current = useSyncExternalStore(
    subscribe,
    () => queue[0] ?? null,
    () => null,
  );
  if (Platform.OS !== "web" || !current) return null;

  const cancel = current.buttons.find((b) => b.style === "cancel");
  const others = current.buttons.filter((b) => b !== cancel);
  const stacked = current.buttons.length > 2;
  const ordered = cancel
    ? stacked
      ? [...others, cancel]
      : [cancel, ...others]
    : others;

  // Closes first, as on a phone, so a button that opens another alert
  // queues it behind nothing.
  const press = (button?: AlertButton) => {
    setQueue(queue.slice(1));
    button?.onPress?.();
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => press(cancel)}>
      <View style={styles.backdrop}>
        <View style={styles.box} role="alertdialog" aria-label={current.title}>
          <View style={styles.copy}>
            <Text style={styles.title}>{current.title}</Text>
            {!!current.message && (
              <Text style={styles.message}>{current.message}</Text>
            )}
          </View>
          <View style={stacked ? undefined : styles.row}>
            {ordered.map((button, i) => (
              <Pressable
                key={`${button.text}-${i}`}
                role="button"
                onPress={() => press(button)}
                style={({ pressed }) => [
                  styles.button,
                  !stacked && styles.rowButton,
                  !stacked && i > 0 && styles.rowDivider,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.buttonText,
                    (button.style === "cancel" || button.isPreferred) &&
                      styles.bold,
                    button.style === "destructive" && styles.destructive,
                  ]}
                >
                  {button.text ?? "OK"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const HAIRLINE = "rgba(60,60,67,0.29)";

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  box: {
    width: 270,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#f2f2f2",
  },
  copy: { paddingHorizontal: 16, paddingTop: 19, paddingBottom: 17, gap: 2 },
  title: {
    fontFamily: "System",
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "600",
    color: "#000000",
    textAlign: "center",
  },
  message: {
    fontFamily: "System",
    fontSize: 13,
    lineHeight: 18,
    color: "#000000",
    textAlign: "center",
  },
  row: { flexDirection: "row" },
  button: {
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HAIRLINE,
  },
  rowButton: { flex: 1 },
  rowDivider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: HAIRLINE,
  },
  pressed: { backgroundColor: "rgba(0,0,0,0.06)" },
  buttonText: {
    fontFamily: "System",
    fontSize: 17,
    color: "#007aff",
  },
  bold: { fontWeight: "600" },
  destructive: { color: "#ff3b30" },
});
