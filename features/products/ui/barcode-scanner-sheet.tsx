// shared/ui/barcode-scanner-sheet.tsx
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useState, useEffect, useRef } from "react";
import {
  CameraView,
  useCameraPermissions,
  BarcodeScanningResult,
} from "expo-camera";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type Props = {
  open: boolean;
  onClose: () => void;
  onScanned: (value: string) => void;
  title?: string;
};

export function BarcodeScannerSheet({
  open,
  onClose,
  onScanned,
  title = "Scan Barcode",
}: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const cooldownRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Only auto-fire the OS prompt when permission was already granted in a
  // previous session (so a return visit stays instant) — otherwise show
  // our own rationale first and let the user trigger the real prompt via
  // a neutral "Continue" (not "Enable Camera" — Guideline 5.1.1(iv) wants
  // pre-permission wording that doesn't presuppose the answer), instead
  // of an unexplained system dialog the moment the sheet opens.

  useEffect(() => {
    if (!open) {
      setScanned(false);
      if (cooldownRef.current) clearTimeout(cooldownRef.current);
    }
  }, [open]);

  const handleBarCodeScanned = ({ data }: BarcodeScanningResult) => {
    if (scanned) return;
    setScanned(true);
    onScanned(data);

    // cooldown before allowing another scan
    cooldownRef.current = setTimeout(() => setScanned(false), 2000);
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={24} color="#fff" />
          </Pressable>
        </View>

        {/* Camera */}
        {!permission ? (
          <View style={styles.center}>
            <ActivityIndicator color="#fff" />
          </View>
        ) : !permission.granted && !permission.canAskAgain ? (
          <View style={styles.center}>
            <Feather name="camera-off" size={48} color="#fff" />
            <Text style={styles.permText}>
              Camera access is turned off for this app. Enable it in your device
              settings to scan barcodes.
            </Text>
          </View>
        ) : !permission.granted ? (
          <View style={styles.center}>
            <Feather name="camera" size={48} color="#fff" />
            <Text style={styles.permText}>
              SalesCenta needs camera access to scan product barcodes.
            </Text>
            <Pressable style={styles.permBtn} onPress={requestPermission}>
              <Text style={styles.permBtnText}>Continue</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.camera}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
              barcodeScannerSettings={{
                barcodeTypes: [
                  "code128",
                  "code39",
                  "ean13",
                  "ean8",
                  "qr",
                  "upc_a",
                  "upc_e",
                ],
              }}
            />

            {/* Sibling, not a child: CameraView doesn't support children —
                it warns and can behave inconsistently. Absolute positioning
                over the camera is the documented approach. */}
            <View
              style={[StyleSheet.absoluteFill, styles.overlay]}
              pointerEvents="none"
            >
              <View style={styles.overlayTop} />
              <View style={styles.overlayMiddle}>
                <View style={styles.overlaySide} />
                <View style={styles.scanWindow}>
                  {/* Corner markers */}
                  <View style={[styles.corner, styles.cornerTL]} />
                  <View style={[styles.corner, styles.cornerTR]} />
                  <View style={[styles.corner, styles.cornerBL]} />
                  <View style={[styles.corner, styles.cornerBR]} />

                  {!!scanned && (
                    <View style={styles.scannedOverlay}>
                      <Feather
                        name="check-circle"
                        size={48}
                        color={Colors.success}
                      />
                      <Text style={styles.scannedText}>Scanned!</Text>
                    </View>
                  )}
                </View>
                <View style={styles.overlaySide} />
              </View>
              <View style={styles.overlayBottom}>
                <Text style={styles.hint}>
                  {scanned ? "Processing..." : "Point camera at barcode"}
                </Text>
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const SCAN_WINDOW = 260;
const OVERLAY_COLOR = "rgba(0,0,0,0.65)";

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 16,
    backgroundColor: "#000",
  },
  title: { fontSize: 17, fontWeight: "600", color: "#fff" },
  camera: { flex: 1 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 32,
  },
  permText: { color: "#fff", fontSize: 15, textAlign: "center" },
  permBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permBtnText: { color: "#fff", fontWeight: "600", fontSize: 14 },

  // Overlay
  overlay: { flex: 1 },
  overlayTop: { flex: 1, backgroundColor: OVERLAY_COLOR },
  overlayMiddle: { flexDirection: "row", height: SCAN_WINDOW },
  overlaySide: { flex: 1, backgroundColor: OVERLAY_COLOR },
  overlayBottom: {
    flex: 1,
    backgroundColor: OVERLAY_COLOR,
    alignItems: "center",
    paddingTop: 24,
  },
  hint: { color: "#fff", fontSize: 14, opacity: 0.8 },
  scanWindow: {
    width: SCAN_WINDOW,
    height: SCAN_WINDOW,
    position: "relative",
  },
  scannedOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  scannedText: { color: "#fff", fontWeight: "600", fontSize: 16 },

  // Corner markers
  corner: {
    position: "absolute",
    width: 24,
    height: 24,
    borderColor: "#fff",
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
});
