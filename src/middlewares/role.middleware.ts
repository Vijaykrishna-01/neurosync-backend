import type { RoleName } from "../utils/rbac.js";
import type { NextFunction, Request, Response } from "express";

export const authorizeRoles =
    (...roles: RoleName[]) => (req: Request, res: Response, next: NextFunction) => {


        if (!req.user || !roles.includes(req.user.role))

            return res.status(403)
                .json({
                    message: "Forbidden"
                });


        next();

    };

export const allowRoles = authorizeRoles;

