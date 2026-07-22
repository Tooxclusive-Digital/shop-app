import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useTeamPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canReadUsers: "users.read",
    canManageRoles: "roles.manage",
    canManagePermissions: "permissions.manage",
  } as const);
}
