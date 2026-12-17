import type { AdminRole } from "@/db/schema";

export type Permission =
  | "dashboard.view"
  | "articles.read"
  | "articles.create"
  | "articles.edit_own"
  | "articles.edit_any"
  | "articles.publish"
  | "articles.delete"
  | "categories.manage"
  | "tags.manage"
  | "media.read"
  | "media.upload"
  | "media.edit"
  | "media.delete"
  | "comments.moderate"
  | "settings.manage";

export const ALL_PERMISSIONS: readonly Permission[] = [
  "dashboard.view",
  "articles.read",
  "articles.create",
  "articles.edit_own",
  "articles.edit_any",
  "articles.publish",
  "articles.delete",
  "categories.manage",
  "tags.manage",
  "media.read",
  "media.upload",
  "media.edit",
  "media.delete",
  "comments.moderate",
  "settings.manage",
] as const;

export const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  super_admin: ALL_PERMISSIONS,
  admin: ALL_PERMISSIONS,
  editor: [
    "dashboard.view",
    "articles.read",
    "articles.create",
    "articles.edit_own",
    "articles.edit_any",
    "articles.publish",
    "articles.delete",
    "categories.manage",
    "tags.manage",
    "media.read",
    "media.upload",
    "media.edit",
    "media.delete",
    "comments.moderate",
  ],
  author: [
    "dashboard.view",
    "articles.read",
    "articles.create",
    "articles.edit_own",
    "media.read",
    "media.upload",
    "media.edit",
  ],
  moderator: [
    "dashboard.view",
    "articles.read",
    "comments.moderate",
  ],
};

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  admin: "Administrator",
  editor: "Editor",
  author: "Author",
  moderator: "Moderator",
};

export function hasPermission(role: AdminRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function getPermissionsForRole(role: AdminRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}
