import type { LoginInput, RegisterInput } from "../models/auth.model.js";
export declare const registerUser: (data: RegisterInput) => Promise<{
    name: string;
    id: number;
    email: string;
    role: import("@prisma/client").$Enums.Role;
    status: import("@prisma/client").$Enums.UserStatus;
    createdById: number | null;
    tokenVersion: never;
}>;
export declare const loginUser: (email: LoginInput["email"], password: LoginInput["password"]) => Promise<{
    user: {
        id: number;
        name: string;
        email: string;
        role: import("@prisma/client").$Enums.Role;
        status: "ACTIVE";
    };
    accessToken: string;
    refreshToken: string;
}>;
export declare const refreshUserToken: (refreshToken: string) => Promise<{
    accessToken: string;
    refreshToken: string;
    user: {
        id: number;
        name: string;
        email: string;
        role: import("@prisma/client").$Enums.Role;
        status: "ACTIVE";
    };
}>;
export declare const revokeRefreshSession: (refreshToken?: string) => Promise<void>;
//# sourceMappingURL=auth.service.d.ts.map