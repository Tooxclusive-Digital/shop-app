import { View, Text, Pressable, Share, StyleSheet } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useStorePublicUrl } from "../hooks/use-store-public-url";

// Small "View Store / Share Link" row for the home screen — text-first
// (not bare icons) since a share/link glyph alone reads ambiguous.
// Hidden entirely if the active store has no domain configured yet.
export function StoreLinkRow() {
  const { activeStoreId } = useStoreScope();
  const { url } = useStorePublicUrl(activeStoreId);
  const [copied, setCopied] = useState(false);

  if (!url) return null;

  const handleCopy = async () => {
    await Clipboard.setStringAsync(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <View style={styles.row}>
      <Pressable
        style={styles.action}
        onPress={() => WebBrowser.openBrowserAsync(url)}
      >
        <Feather name="external-link" size={13} color={Colors.primary} />
        <Text style={styles.actionText}>View Store</Text>
      </Pressable>

      <Pressable
        style={styles.action}
        onPress={() => Share.share({ message: url, url })}
        onLongPress={handleCopy}
      >
        <Feather
          name={copied ? "check" : "share-2"}
          size={13}
          color={copied ? Colors.success : Colors.primary}
        />
        <Text style={styles.actionText}>{copied ? "Copied" : "Share Link"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  actionText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.primary,
  },
});
