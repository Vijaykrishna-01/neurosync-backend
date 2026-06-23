import type { UpdateUserInput, UserInput } from "../models/user.model.js";
export declare const createUser: (actor: Express.UserContext, data: UserInput) => Promise<{
    name: string;
    id: number;
    email: string;
    role: import("@prisma/client").$Enums.Role;
    status: import("@prisma/client").$Enums.UserStatus;
    createdById: number | null;
    tokenVersion: never;
}>;
export declare const getUsers: () => Promise<{
    name: string;
    id: number;
    email: string;
    role: import("@prisma/client").$Enums.Role;
    status: import("@prisma/client").$Enums.UserStatus;
    createdById: number | null;
    tokenVersion: never;
}[]>;
export declare const getUserById: (actor: Express.UserContext, id: string) => Promise<{
    name: string;
    id: number;
    email: string;
    role: import("@prisma/client").$Enums.Role;
    status: import("@prisma/client").$Enums.UserStatus;
    createdById: number | null;
    tokenVersion: never;
} | null>;
export declare const updateUser: (actor: Express.UserContext, id: string, data: UpdateUserInput) => Promise<{
    name: string;
    id: number;
    email: string;
    role: import("@prisma/client").$Enums.Role;
    status: import("@prisma/client").$Enums.UserStatus;
    createdById: number | null;
    tokenVersion: never;
}>;
export declare const deleteUser: (actor: Express.UserContext, id: string) => Promise<{
    name: string;
    id: number;
    email: string;
    role: import("@prisma/client").$Enums.Role;
    status: import("@prisma/client").$Enums.UserStatus;
    createdById: number | null;
    tokenVersion: never;
}>;
export declare const approveUser: (actor: Express.UserContext, id: string) => Promise<{
    name: string;
    id: number;
    email: string;
    role: import("@prisma/client").$Enums.Role;
    status: import("@prisma/client").$Enums.UserStatus;
    createdById: number | null;
    tokenVersion: never;
}>;
//# sourceMappingURL=user.service.d.ts.map