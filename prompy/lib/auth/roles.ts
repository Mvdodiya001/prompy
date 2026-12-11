import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/admin/access";

/**
 * Account roles, stored in `user.role` by Better Auth's admin plugin.
 *
 * - user: every account. Anyone signed in can star, keep a library and submit
 *   prompts, so "creator" is not a role.
 * - reviewer: reviews submissions and handles reports.
 * - admin: reviewer rights plus user and session management.
 *
 * Official Prompy authorship (profile.is_official) and a prompt's reviewed or
 * tested status are separate from these roles.
 */
export const ROLES = ["user", "reviewer", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  user: "Member",
  reviewer: "Reviewer",
  admin: "Admin",
};

export const isRole = (value: unknown): value is Role =>
  typeof value === "string" && (ROLES as readonly string[]).includes(value);

/** Better Auth stores several roles as a comma-separated string. */
export function parseRoles(value: string | string[] | null | undefined): Role[] {
  const list = Array.isArray(value) ? value : (value ?? "user").split(",");
  const roles = list.map((role) => role.trim()).filter(isRole);
  return roles.length ? roles : ["user"];
}

/**
 * Permission statements: Better Auth's admin statements plus Prompy's own
 * review resources. Impersonation is granted to nobody.
 */
export const statements = {
  ...defaultStatements,
  submission: ["list", "review"],
  report: ["list", "resolve"],
} as const;

export const ac = createAccessControl(statements);

export const roles = {
  user: ac.newRole({ user: [], session: [] }),
  reviewer: ac.newRole({
    submission: ["list", "review"],
    report: ["list", "resolve"],
  }),
  admin: ac.newRole({
    user: ["list", "get", "set-role", "ban", "update"],
    session: ["list", "revoke"],
    submission: ["list", "review"],
    report: ["list", "resolve"],
  }),
} satisfies Record<Role, unknown>;

export const ADMIN_ROLES: Role[] = ["admin"];

export type Permission = {
  [K in keyof typeof statements]?: (typeof statements)[K][number][];
};

/** Synchronous role check, usable on the server and for UI hints. */
export function hasPermission(
  role: string | string[] | null | undefined,
  permission: Permission,
): boolean {
  return parseRoles(role).some(
    (name) => roles[name].authorize(permission as Record<string, string[]>).success,
  );
}
