import type { RoleName } from "../utils/rbac.js";
import type { UpdateUserInput, UserInput } from "../models/user.model.js";
export declare const createUser: (actor: Express.UserContext, data: UserInput) => Promise<{
    name: string;
    id: number;
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
    userRoles: {
        role: {
            name: string;
        };
    }[];
}>;
export declare const getUsers: () => Promise<{
    name: string;
    id: number;
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
    userRoles: {
        role: {
            name: string;
        };
    }[];
}[]>;
export declare const getUserById: (actor: Express.UserContext, id: string) => Promise<{
    name: string;
    id: number;
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
    userRoles: {
        role: {
            name: string;
        };
    }[];
} | null>;
export declare const updateUser: (actor: Express.UserContext, id: string, data: UpdateUserInput) => Promise<{
    name: string;
    id: number;
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
    userRoles: {
        role: {
            name: string;
        };
    }[];
}>;
export declare const deleteUser: (actor: Express.UserContext, id: string) => Promise<{
    name: string;
    id: number;
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
    userRoles: {
        role: {
            name: string;
        };
    }[];
}>;
export declare const approveUser: (actor: Express.UserContext, id: string, role?: RoleName) => Promise<{
    name: string;
    id: number;
    email: string;
    status: import("@prisma/client").$Enums.UserStatus;
    tokenVersion: number;
    createdById: number | null;
    approvedBy: {
        name: string;
        id: number;
    } | null;
    userRoles: {
        role: {
            name: string;
        };
    }[];
} | null>;
//# sourceMappingURL=user.service.d.ts.map