import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useCampaignPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "campaigns.read",
    canManage: "campaigns.manage",
  } as const);
}
