import { useMemo } from "react";
import { useAuthStore } from "@/shared/store/auth-store";

export function parsePermissions(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as string[];
    } catch {
      return [];
    }
  }
  return [];
}

export function useAuthPermissions() {
  const { session, status } = useAuthStore();

  const permissions = useMemo(
    () => parsePermissions(session?.user?.permissions),
    [session?.user?.permissions],
  );

  return { permissions, status, session };
}
