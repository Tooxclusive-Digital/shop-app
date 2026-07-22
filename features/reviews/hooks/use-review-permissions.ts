import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useReviewPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "reviews.read",
    canModerate: "reviews.moderate",
  } as const);
}
