import type { NextFunction, Request, Response } from "express";
import prisma from "../lib/prisma.js";
import { assertActiveUser, safeUserSelect } from "../utils/rbac.js";
import { verifyAccessToken } from "../utils/jwt.js";



export const authMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {


        const token =
            req.headers.authorization
                ?.split(" ")[1];



        if (!token)

            return res.status(401)
                .json({
                    message: "No token"
                });



        try {


            const decoded = verifyAccessToken(token);
            const user = await prisma.user.findUnique({
                where: {
                    id: decoded.id,
                },
                select: safeUserSelect,
            });

            if (!user) {
                return res.status(401)
                    .json({
                        message: "Invalid token"
                    });
            }

            assertActiveUser(user.status);

            if (user.tokenVersion !== decoded.tokenVersion) {
                return res.status(401)
                    .json({
                        message: "Token has been revoked"
                    });
            }

            req.user = user;


            next();



        }
        catch (error) {

            const status =
                error instanceof Error && "status" in error
                    ? Number((error as Error & { status?: number }).status ?? 401)
                    : 401;

            res.status(status)
                .json({
                    message: status === 403
                        ? "Account is not active"
                        : "Invalid token"
                })

        }


    };
