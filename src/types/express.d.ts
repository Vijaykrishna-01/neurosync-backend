import type { UserStatus } from "@prisma/client";

type RoleName = "SUPERADMIN" | "ADMIN" | "TEACHER" | "REVIEWER" | "STUDENT";

declare global {
  namespace Express {
    interface UserContext {
      id: number;
      role: RoleName;
      status: UserStatus;
      email: string;
      name: string;
      tokenVersion: number;
    }

    interface Request {
      user?: UserContext;
    }
  }
}

export {};
