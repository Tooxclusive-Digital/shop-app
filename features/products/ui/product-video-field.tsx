import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { Colors } from "@/shared/constants/colors";
import { MAX_VIDEO_MB, MAX_VIDEO_SECONDS } from "../config/media-limits";

type Props = {
  /** The saved video's address, for Play. A new pick has none yet. */
  savedUrl: string | null;
  name?: string | null;
  meta?: string;
  /** A video is picked or saved. */
  hasVideo: boolean;
  isNew: boolean;
  progress: number | null;
  heavy: boolean;
  error: string | null;
  removing?: boolean;
  disabled?: boolean;
  onPick: () => void;
  onRemove: () => void;
};

/**
 * The product's video, under its photos, as admin's ProductVideoField
 * (#101): one clip that plays muted on a loop as the gallery's last
 * slide. A new pick uploads on save, like the photos. The app has no
 * player of its own, so Play opens the saved video in the browser.
 */
export function ProductVideoField({
  savedUrl,
  name,
  meta,
  hasVideo,
  isNew,
  progress,
  heavy,
  error,
  removing,
  disabled,
  onPick,
  onRemove,
}: Props) {
  const busy = disabled || progress != null;

  return (
    <View style={styles.wrapper}>
      <View>
        <Text style={styles.label}>Video</Text>
        <Text style={styles.hint}>
          Optional. Plays muted on a loop after your photos.
        </Text>
      </View>

      {hasVideo ? (
        <View style={styles.card}>
          <Pressable
            style={styles.tile}
            disabled={!savedUrl || isNew}
            onPress={() => savedUrl && WebBrowser.openBrowserAsync(savedUrl)}
            accessibilityLabel="Play the video"
          >
            <Feather
              name={savedUrl && !isNew ? "play" : "film"}
              size={20}
              color={Colors.primary}
            />
          </Pressable>
          <View style={styles.body}>
            <Text style={styles.name} numberOfLines={1}>
              {name || "Video"}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {progress != null
                ? `Uploading… ${Math.round(progress * 100)}%`
                : [meta, isNew ? "Uploads when you save" : ""]
                    .filter(Boolean)
                    .join(" · ")}
            </Text>
            {progress != null ? (
              <View style={styles.track}>
                <View
                  style={[
                    styles.bar,
                    { width: `${Math.round(progress * 100)}%` },
                  ]}
                />
              </View>
            ) : null}
            <View style={styles.actions}>
              <Pressable
                style={[styles.action, busy && styles.disabled]}
                disabled={busy}
                onPress={onPick}
              >
                <Text style={styles.actionText}>Replace</Text>
              </Pressable>
              <Pressable
                style={[styles.action, (busy || removing) && styles.disabled]}
                disabled={busy || removing}
                onPress={onRemove}
              >
                <Feather name="x" size={14} color={Colors.foreground} />
                <Text style={styles.actionText}>
                  {removing ? "Removing…" : "Remove"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : (
        <Pressable
          style={({ pressed }) => [
            styles.add,
            pressed && { opacity: 0.7 },
            disabled && styles.disabled,
          ]}
          disabled={disabled}
          onPress={onPick}
        >
          <View style={styles.addIcon}>
            <Feather name="film" size={16} color={Colors.foregroundMuted} />
          </View>
          <View style={styles.body}>
            <Text style={styles.addTitle}>Add a video</Text>
            <Text style={styles.meta}>
              {`MP4 or WebM, up to ${MAX_VIDEO_SECONDS} seconds and ${MAX_VIDEO_MB} MB`}
            </Text>
          </View>
        </Pressable>
      )}

      {heavy && !error ? (
        <Text style={styles.warning}>
          This is large for shoppers on mobile data. Under 15 MB loads faster.
        </Text>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  hint: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  card: {
    flexDirection: "row",
    gap: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
  },
  tile: {
    width: 64,
    height: 84,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1, minWidth: 0, gap: 2, justifyContent: "center" },
  name: { fontSize: 14, color: Colors.foreground },
  meta: { fontSize: 12, color: Colors.placeholder },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.muted,
    overflow: "hidden",
    marginTop: 4,
  },
  bar: { height: 4, backgroundColor: Colors.primary },
  actions: { flexDirection: "row", gap: 8, marginTop: 8 },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionText: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  disabled: { opacity: 0.5 },
  add: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.border,
    borderRadius: 10,
  },
  addIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  addTitle: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  warning: { fontSize: 12, color: Colors.warning },
  error: { fontSize: 12, color: Colors.error },
});
