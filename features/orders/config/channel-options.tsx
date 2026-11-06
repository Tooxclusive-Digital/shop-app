import { View, Text, Image, StyleSheet } from "react-native";
import { Feather, FontAwesome5 } from "@expo/vector-icons";

/** Where a manual order came from, with its icon (the New order screen). */
export type ChannelValue =
  | "manual"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "chowdeck"
  | "glovo"
  | "jumia"
  | "konga"
  | "amazon";

type ChannelIcon =
  | { type: "ionicon"; name: string; color: string }
  | { type: "fa5"; name: string; color: string }
  | { type: "image"; uri: string }
  | { type: "badge"; letter: string; bg: string };

type ChannelOption = {
  value: ChannelValue;
  label: string;
  icon: ChannelIcon;
};

export const CHANNEL_OPTIONS: ChannelOption[] = [
  {
    value: "manual",
    label: "Walk-in",
    icon: { type: "ionicon", name: "shopping-bag", color: "#6366f1" },
  },
  {
    value: "whatsapp",
    label: "WhatsApp",
    icon: { type: "fa5", name: "whatsapp", color: "#25d366" },
  },
  {
    value: "instagram",
    label: "Instagram",
    icon: { type: "fa5", name: "instagram", color: "#e1306c" },
  },
  {
    value: "facebook",
    label: "Facebook",
    icon: { type: "fa5", name: "facebook", color: "#1877f2" },
  },
  {
    value: "tiktok",
    label: "TikTok",
    icon: {
      type: "image",
      uri: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1edf-5275-7010-b00c-c1a2c8e8ae8d-tiktok_3621450.png",
    },
  },
  {
    value: "chowdeck",
    label: "Chowdeck",
    icon: {
      type: "image",
      uri: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1edf-f372-70b0-9589-593ac589e774-PMuBVFDy_400x400-removebg-preview.png",
    },
  },
  {
    value: "glovo",
    label: "Glovo",
    icon: {
      type: "image",
      uri: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1ee1-1c01-77a3-bf28-ad7e2b3d8718-79e17f236280471.Y3JvcCwxMjczLDk5NSwyNzQsMA-removebg-preview.png",
    },
  },
  {
    value: "jumia",
    label: "Jumia",
    icon: {
      type: "image",
      uri: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1ee0-1a58-7105-842c-c45a1b0e3a87-Jumia_Group-Logo.png",
    },
  },
  {
    value: "konga",
    label: "Konga",
    icon: {
      type: "image",
      uri: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1ee0-794d-7810-8c6a-52738dd9c9ca-Konga-Logo-1000-x-700-removebg-preview.png",
    },
  },
  {
    value: "amazon",
    label: "Amazon",
    icon: { type: "fa5", name: "amazon", color: "#ff9900" },
  },
];

export function ChannelIconView({
  icon,
  size = 26,
}: {
  icon: ChannelIcon;
  size?: number;
}) {
  if (icon.type === "ionicon") {
    return <Feather name={icon.name as any} size={size} color={icon.color} />;
  }
  if (icon.type === "fa5") {
    return <FontAwesome5 name={icon.name} size={size - 2} color={icon.color} />;
  }
  if (icon.type === "image") {
    return (
      <Image
        source={{ uri: icon.uri }}
        style={{ width: size + 6, height: size + 6 }}
        resizeMode="contain"
      />
    );
  }
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: icon.bg, width: size + 6, height: size + 6 },
      ]}
    >
      <Text style={styles.badgeLetter}>{icon.letter}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeLetter: { fontSize: 11, fontWeight: "600", color: "#fff" },
});
