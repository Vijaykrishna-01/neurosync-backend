import type { Role, UserStatus } from "@prisma/client";

declare global {
  namespace Express {
    interface UserContext {
      id: number;
      role: Role;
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
