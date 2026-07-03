import type { UserStatus } from "@prisma/client";
export type RoleName = "SUPERADMIN" | "ADMIN" | "TEACHER" | "REVIEWER" | "STUDENT";
export declare const roleHierarchy: Record<RoleName, number>;
export declare const managerRoles: RoleName[];
export declare const normalizeEmail: (email: string) => string;
export declare const isHigherRole: (actorRole: RoleName, targetRole: RoleName) => boolean;
export declare const assertCanManageRole: (actorRole: RoleName, targetRole: RoleName) => void;
export declare const assertActiveUser: (status: UserStatus) => void;
export declare const safeUserSelect: {
    readonly id: true;
    readonly name: true;
    readonly email: true;
    readonly status: true;
    readonly tokenVersion: true;
    readonly createdById: true;
    readonly userRoles: {
        readonly select: {
            readonly role: {
                readonly select: {
                    readonly name: true;
                };
            };
        };
    };
};
export declare const getPrimaryRole: (userRoles?: {
    role: {
        name: string;
    };
}[]) => RoleName;
export type SafeUser = {
    id: number;
    name: string;
    email: string;
    role: RoleName;
    status: UserStatus;
    tokenVersion: number;
    createdById: number | null;
};
//# sourceMappingURL=rbac.d.ts.map