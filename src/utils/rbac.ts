import type { UserStatus } from "@prisma/client";

export type RoleName = "SUPERADMIN" | "ADMIN" | "TEACHER" | "REVIEWER" | "STUDENT";

export const roleHierarchy: Record<RoleName, number> = {
  SUPERADMIN: 4,
  ADMIN: 3,
  TEACHER: 2,
  REVIEWER: 1,
  STUDENT: 1,
};

export const managerRoles: RoleName[] = ["SUPERADMIN", "ADMIN", "TEACHER"];

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

const normalizeRoleCode = (value: string): RoleName => {
  const normalized = value.toUpperCase().replace(/[^A-Z0-9]+/g, "_");

  if (normalized.includes("SUPER")) return "SUPERADMIN";
  if (normalized.includes("ADMIN")) return "ADMIN";
  if (normalized.includes("TEACHER")) return "TEACHER";
  if (normalized.includes("REVIEWER")) return "REVIEWER";
  if (normalized.includes("STUDENT")) return "STUDENT";

  return "STUDENT";
};

export const isHigherRole = (actorRole: RoleName, targetRole: RoleName) =>
  (roleHierarchy[actorRole] ?? 0) > (roleHierarchy[targetRole] ?? 0);

export const assertCanManageRole = (actorRole: RoleName, targetRole: RoleName) => {
  if (!isHigherRole(actorRole, targetRole)) {
    const error = new Error("You cannot manage users with equal or higher roles");
    Object.assign(error, { status: 403 });
    throw error;
  }
};

export const assertActiveUser = (status: UserStatus) => {
  if (status !== "ACTIVE") {
    const error = new Error("Account is not active");
    Object.assign(error, { status: 403 });
    throw error;
  }
};

export const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  status: true,
  tokenVersion: true,
  createdById: true,
  userRoles: {
    select: {
      role: {
        select: {
          name: true,
        },
      },
    },
  },
} as const;

export const getPrimaryRole = (userRoles?: { role: { name: string } }[]) => {
  if (!userRoles || userRoles.length === 0) {
    return "STUDENT" as RoleName;
  }

  const ranked = userRoles
    .map((ur) => normalizeRoleCode(ur.role.name))
    .sort((a, b) => roleHierarchy[b] - roleHierarchy[a]);

  return ranked[0] ?? ("STUDENT" as RoleName);
};

export type SafeUser = {
  id: number;
  name: string;
  email: string;
  role: RoleName;
  status: UserStatus;
  tokenVersion: number;
  createdById: number | null;
};
