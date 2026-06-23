import type { Role } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
export declare const allowRoles: (...roles: Role[]) => (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
//# sourceMappingURL=role.middleware.d.ts.map