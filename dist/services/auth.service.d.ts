import type { LoginInput, RegisterInput } from "../models/auth.model.js";
import type { RoleName } from "../utils/rbac.js";
export declare const registerUser: (data: RegisterInput) => Promise<{
    role: RoleName;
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
export declare const loginUser: (email: LoginInput["email"], password: LoginInput["password"]) => Promise<{
    user: {
        id: number;
        name: string;
        email: string;
        role: RoleName;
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
        role: RoleName;
        status: "ACTIVE";
    };
}>;
export declare const revokeRefreshSession: (refreshToken?: string) => Promise<void>;
//# sourceMappingURL=auth.service.d.ts.map