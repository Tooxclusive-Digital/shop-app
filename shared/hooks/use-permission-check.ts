import { useMemo } from "react";

/**
 * Pass the raw permissions array plus a map of flag name -> permission key(s),
 * get back an object of `can*` booleans. A value can be a single permission
 * key or an array (all must be present — AND logic). Mirrors the admin's
 * use-permission-check so gating reads the same across web and mobile.
 */
export function usePermissionCheck<
  T extends Record<string, string | readonly string[]>,
>(permissions: readonly string[], map: T): { [K in keyof T]: boolean } {
  return useMemo(() => {
    const permSet = new Set(permissions);
    const result = {} as { [K in keyof T]: boolean };

    for (const key in map) {
      const required = map[key];
      const keys = Array.isArray(required) ? required : [required];
      result[key] = (keys as string[]).every((k) => permSet.has(k));
    }

    return result;
  }, [permissions, map]);
}
