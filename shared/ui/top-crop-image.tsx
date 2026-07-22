import { useState } from "react";
import {
  View,
  Image,
  type ImageSourcePropType,
  type ViewStyle,
} from "react-native";
import { Colors } from "@/shared/constants/colors";

type Props = {
  source: ImageSourcePropType;
  height: number;
  style?: ViewStyle;
  borderRadius?: number;
};

// Cover-style image that always shows the TOP of the source instead of
// center-cropping. Standard resizeMode="cover" centers the crop, which
// chops off the top of portrait/tall photos (product shots, blog covers,
// campaign images). This clips a fixed-height box and scales the image to
// full container width at its natural aspect ratio, anchored to the top —
// so anything cropped is always from the bottom, never the top.
export function TopCropImage({ source, height, style, borderRadius }: Props) {
  const [naturalRatio, setNaturalRatio] = useState(1);

  return (
    <View
      style={[
        { width: "100%", height, overflow: "hidden", borderRadius, backgroundColor: Colors.muted },
        style,
      ]}
    >
      <Image
        source={source}
        style={{ width: "100%", aspectRatio: naturalRatio }}
        resizeMode="cover"
        onLoad={(e) => {
          const { width, height: h } = e.nativeEvent.source;
          if (width && h) setNaturalRatio(width / h);
        }}
      />
    </View>
  );
}
