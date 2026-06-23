import type { Role, User, UserStatus } from "@prisma/client";
export declare const roleHierarchy: Record<Role, number>;
export declare const managerRoles: Role[];
export declare const normalizeEmail: (email: string) => string;
export declare const isHigherRole: (actorRole: Role, targetRole: Role) => boolean;
export declare const assertCanManageRole: (actorRole: Role, targetRole: Role) => void;
export declare const assertActiveUser: (status: UserStatus) => void;
export declare const safeUserSelect: {
    readonly id: true;
    readonly name: true;
    readonly email: true;
    readonly role: true;
    readonly status: true;
    readonly tokenVersion: true;
    readonly createdById: true;
};
export type SafeUser = Pick<User, "id" | "name" | "email" | "role" | "status" | "tokenVersion" | "createdById">;
//# sourceMappingURL=rbac.d.ts.map