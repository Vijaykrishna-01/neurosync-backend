import type { Request, Response, NextFunction } from "express";

import {
    registerSchema,
    loginSchema
}
    from "../models/auth.model.js";


import {
    registerUser,
    loginUser,
    refreshUserToken,
    revokeRefreshSession,
}
    from "../services/auth.service.js";
import { getRefreshCookieOptions, refreshCookieName } from "../utils/cookies.js";



export const register =
    async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {


        try {


            const data =
                registerSchema.parse(req.body);


            const user =
                await registerUser(data);


            res.status(201)
                .json(user);



        }
        catch (err) {

            next(err)

        }

    };





export const login =
    async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {


        try {


            const data =
                loginSchema.parse(req.body);


            const result =
                await loginUser(
                    data.email,
                    data.password
                );


            res.cookie(
                refreshCookieName,
                result.refreshToken,
                getRefreshCookieOptions()
            );
            res.json({
                accessToken: result.accessToken,
                user: result.user,
            });



        }
        catch (err) {

            next(err)

        }


    };





export const logout =
    async (
        req: Request,
        res: Response
    ) => {


        await revokeRefreshSession(req.cookies?.[refreshCookieName]);
        res.clearCookie(
            refreshCookieName,
            getRefreshCookieOptions()
        );
        res.json({

            message: "Logged out"

        });


    };

export const refresh =
    async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        try {
            const refreshToken = req.cookies?.[refreshCookieName];

            if (!refreshToken) {
                res.status(401).json({
                    message: "Refresh token is required"
                });
                return;
            }

            const result = await refreshUserToken(refreshToken);

            res.cookie(
                refreshCookieName,
                result.refreshToken,
                getRefreshCookieOptions()
            );

            res.json({
                accessToken: result.accessToken,
                user: result.user,
            });
        }
        catch (err) {
            next(err);
        }
    };
