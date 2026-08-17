import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useTeamPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canReadUsers: "users.read",
    canManageRoles: "roles.manage",
    canManagePermissions: "permissions.manage",
    // Inviting a teammate only needs users.invite — matches admin-web's
    // permission-catalog.ts, which maps the invite action to this
    // permission specifically rather than the broader permissions.manage
    // (store-admin-level) permission mobile was previously gating on.
    canInviteUsers: "users.invite",
  } as const);
}
