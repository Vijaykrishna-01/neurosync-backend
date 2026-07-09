import type { RoleName } from "../utils/rbac.js";
import type { UpdateUserInput, UserInput } from "../models/user.model.js";
export declare const createUser: (actor: Express.UserContext, data: UserInput) => Promise<{
    id: number;
    name: string;
    userRoles: {
        role: {
            name: string;
        };
    }[];
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
}>;
export declare const getUsers: () => Promise<{
    id: number;
    name: string;
    userRoles: {
        role: {
            name: string;
        };
    }[];
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
}[]>;
export declare const getUserById: (actor: Express.UserContext, id: string) => Promise<{
    id: number;
    name: string;
    userRoles: {
        role: {
            name: string;
        };
    }[];
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
} | null>;
export declare const updateUser: (actor: Express.UserContext, id: string, data: UpdateUserInput) => Promise<{
    id: number;
    name: string;
    userRoles: {
        role: {
            name: string;
        };
    }[];
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
}>;
export declare const deleteUser: (actor: Express.UserContext, id: string) => Promise<{
    id: number;
    name: string;
    userRoles: {
        role: {
            name: string;
        };
    }[];
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
}>;
export declare const approveUser: (actor: Express.UserContext, id: string, role?: RoleName) => Promise<{
    id: number;
    name: string;
    userRoles: {
        role: {
            name: string;
        };
    }[];
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
    approvedBy: {
        id: number;
        name: string;
    } | null;
} | null>;
//# sourceMappingURL=user.service.d.ts.map