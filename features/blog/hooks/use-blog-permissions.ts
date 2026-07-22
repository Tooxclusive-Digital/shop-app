import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useBlogPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "blog.posts.read",
    canCreate: "blog.posts.create",
    canUpdate: "blog.posts.update",
    canPublish: "blog.posts.publish",
    canDelete: "blog.posts.delete",
  } as const);
}
