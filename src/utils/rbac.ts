import type { Role, UserStatus } from "@prisma/client";

export const roleHierarchy: Record<Role, number> = {
  SUPERADMIN: 4,
  ADMIN: 3,
  TEACHER: 2,
  REVIEWER: 1,
  STUDENT: 1,
};

export const managerRoles: Role[] = ["SUPERADMIN", "ADMIN", "TEACHER"];

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const isHigherRole = (actorRole: Role, targetRole: Role) =>
  roleHierarchy[actorRole] > roleHierarchy[targetRole];

export const assertCanManageRole = (actorRole: Role, targetRole: Role) => {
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
  role: true,
  status: true,
  tokenVersion: true,
  createdById: true,
} as const;

export type SafeUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  tokenVersion: number;
  createdById: number | null;
};
