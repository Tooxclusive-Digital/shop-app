import { useState } from "react";
import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  HEAVY_VIDEO_MB,
  MAX_VIDEO_MB,
  MAX_VIDEO_SECONDS,
  VIDEO_TYPES,
} from "../config/media-limits";

export type PendingVideo = {
  uri: string;
  mimeType: string;
  fileName: string;
  seconds: number | null;
  bytes: number | null;
};

/** The gallery entry the product update takes for the video. */
export type VideoDto = {
  key?: string;
  url: string;
  fileName?: string;
  mimeType: string;
  altText?: string;
};

const mimeFromName = (name: string) => {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "mp4" || ext === "m4v") return "video/mp4";
  if (ext === "webm") return "video/webm";
  if (ext === "mov") return "video/quicktime";
  return "";
};

/**
 * A product's one video, as admin's useProductVideo (#101): picked from
 * the phone, checked before anything uploads, and uploaded on save with
 * progress, since a 30 MB clip takes a while on mobile data. The backend
 * checks the type and size again.
 */
export function useProductVideo() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const [pending, setPending] = useState<PendingVideo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const pick = async () => {
    setError(null);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      setError("Allow access to your photos to add a video.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      allowsMultipleSelection: false,
      // iPhone videos are .mov, which the storefront can't play
      // everywhere: this converts them to H.264 MP4. 720p keeps a minute
      // well under the size limit and is plenty for a gallery slide.
      videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
    });
    if (result.canceled || !result.assets?.length) return;

    const asset = result.assets[0];
    const fileName =
      asset.fileName ?? asset.uri.split("/").pop() ?? `video-${Date.now()}.mp4`;
    const mimeType = (asset.mimeType || mimeFromName(fileName)).toLowerCase();
    if (!VIDEO_TYPES.includes(mimeType)) {
      setError("Use an MP4 or WebM video.");
      return;
    }

    const seconds = asset.duration != null ? asset.duration / 1000 : null;
    if (seconds != null && seconds > MAX_VIDEO_SECONDS + 0.5) {
      setError(
        `That video is ${Math.round(seconds)} seconds. Keep it to ${MAX_VIDEO_SECONDS} seconds or less.`,
      );
      return;
    }

    let bytes = asset.fileSize ?? null;
    if (bytes == null && Platform.OS !== "web") {
      const info = await FileSystem.getInfoAsync(asset.uri);
      bytes = info.exists ? (info.size ?? null) : null;
    }
    if (bytes != null && bytes > MAX_VIDEO_MB * 1024 * 1024) {
      setError(
        `That video is ${(bytes / 1024 / 1024).toFixed(0)} MB. Videos can be up to ${MAX_VIDEO_MB} MB.`,
      );
      return;
    }

    setPending({ uri: asset.uri, mimeType, fileName, seconds, bytes });
  };

  const clear = () => {
    setPending(null);
    setError(null);
    setProgress(null);
  };

  /** Uploads the picked video and returns its gallery entry. */
  const upload = async (
    productId: string,
    altText: string,
  ): Promise<VideoDto | null> => {
    if (!pending) return null;
    const res = await axios.post("/api/media/products/presign", {
      count: 1,
      files: [{ fileName: pending.fileName, mimeType: pending.mimeType }],
      storeId: activeStoreId,
      productId,
    });
    const [u] = res.data?.uploads ?? res.data?.data?.uploads ?? [];
    if (!u) throw new Error("Could not start the video upload.");

    setProgress(0);
    try {
      const task = FileSystem.createUploadTask(
        u.uploadUrl,
        pending.uri,
        {
          httpMethod: "PUT",
          headers: { "Content-Type": pending.mimeType },
          uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
        },
        ({ totalBytesSent, totalBytesExpectedToSend }) => {
          if (totalBytesExpectedToSend > 0) {
            setProgress(totalBytesSent / totalBytesExpectedToSend);
          }
        },
      );
      const result = await task.uploadAsync();
      if (!result || result.status < 200 || result.status >= 300) {
        throw new Error("The video didn't upload. Try again.");
      }
    } finally {
      setProgress(null);
    }

    return {
      key: u.key,
      url: u.url,
      fileName: pending.fileName,
      mimeType: pending.mimeType,
      altText,
    };
  };

  const heavy =
    !!pending?.bytes && pending.bytes > HEAVY_VIDEO_MB * 1024 * 1024;

  return { pending, error, setError, progress, heavy, pick, clear, upload };
}
