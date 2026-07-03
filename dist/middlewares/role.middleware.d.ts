import type { RoleName } from "../utils/rbac.js";
import type { NextFunction, Request, Response } from "express";
export declare const authorizeRoles: (...roles: RoleName[]) => (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const allowRoles: (...roles: RoleName[]) => (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
//# sourceMappingURL=role.middleware.d.ts.map