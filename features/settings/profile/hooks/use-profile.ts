import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { UpdateProfilePayload, UserProfile } from "../types/profile.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetProfile() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["user", "profile"],
    enabled,
    queryFn: async () => {
      const res = await axios.get("/api/auth/profile");
      const d = res.data.data ?? res.data;
      return {
        ...d,
        firstName: d.firstName ?? d.first_name,
        lastName: d.lastName ?? d.last_name,
      } as UserProfile;
    },
  });
}

export function useUpdateProfile() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateProfilePayload) => {
      const res = await axios.patch("/api/auth/profile", {
        first_name: payload.firstName,
        last_name: payload.lastName,
        ...(payload.avatar ? { avatar: payload.avatar } : {}),
      });
      const d = res.data.data ?? res.data;
      return {
        ...d,
        firstName: d.firstName ?? d.first_name,
        lastName: d.lastName ?? d.last_name,
      } as UserProfile;
    },
    onMutate: async (payload) => {
      await qc.cancelQueries({ queryKey: ["user", "profile"] });
      const previous = qc.getQueryData<UserProfile>(["user", "profile"]);

      qc.setQueryData<UserProfile>(["user", "profile"], (old) => {
        if (!old) return old;
        return {
          ...old,
          firstName: payload.firstName ?? old.firstName,
          lastName: payload.lastName ?? old.lastName,
          ...(payload.avatar ? { avatar: payload.avatar } : {}),
        };
      });

      return { previous };
    },
    onSuccess: (data) => {
      qc.setQueryData<UserProfile>(["user", "profile"], (old) => {
        if (!old) return old;
        return { ...old, ...data };
      });
    },
    onError: (_err, _payload, context: any) => {
      if (context?.previous) {
        qc.setQueryData(["user", "profile"], context.previous);
      }
    },
  });
}

export function usePickAvatar() {
  const [base64, setBase64] = useState<string | null>(null);

  const pick = async (): Promise<string | null> => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return null;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]) return null;

    const asset = result.assets[0];
    const mimeType = asset.mimeType ?? "image/jpeg";
    const b64 = asset.base64;
    if (!b64) return null;

    const dataUri = `data:${mimeType};base64,${b64}`;
    setBase64(dataUri);
    return dataUri;
  };

  const clear = () => setBase64(null);

  return { base64, pick, clear };
}
