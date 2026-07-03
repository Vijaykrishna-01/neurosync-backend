import prisma from "../lib/prisma.js";
import { safeUserSelect, getPrimaryRole } from "../utils/rbac.js";
import { registerSchema, loginSchema } from "../models/auth.model.js";
import { registerUser, loginUser, refreshUserToken, revokeRefreshSession, } from "../services/auth.service.js";
import { menuService } from "../services/menu.service.js";
import { getRefreshCookieOptions, refreshCookieName, } from "../utils/cookies.js";
import { verifyAccessToken } from "../utils/jwt.js";
export const register = async (req, res, next) => {
    try {
        const data = registerSchema.parse(req.body);
        const user = await registerUser(data);
        res.status(201).json(user);
    }
    catch (err) {
        next(err);
    }
};
export const login = async (req, res, next) => {
    try {
        const data = loginSchema.parse(req.body);
        let result;
        try {
            result = await loginUser(data.email, data.password);
        }
        catch (err) {
            if (err instanceof Error && err.message === "Account not approved") {
                res.status(403).json({
                    success: false,
                    message: "Your account is pending for approval",
                });
                return;
            }
            throw err; // re-throw anything else to outer catch
        }
        res.cookie(refreshCookieName, result.refreshToken, getRefreshCookieOptions());
        // Include the user's menu tree in the login response for faster client render
        const menu = await menuService.getMenusForUser(result.user.id);
        res.json({
            success: true,
            accessToken: result.accessToken,
            user: result.user,
            menu,
        });
    }
    catch (err) {
        next(err);
    }
};
export const logout = async (req, res) => {
    await revokeRefreshSession(req.cookies?.[refreshCookieName]);
    res.clearCookie(refreshCookieName, getRefreshCookieOptions());
    res.json({
        message: "Logged out",
    });
};
export const refresh = async (req, res, next) => {
    try {
        const refreshToken = req.cookies?.[refreshCookieName] || req.body?.refreshToken;
        if (!refreshToken) {
            res.status(401).json({
                message: "Refresh token is required",
            });
            return;
        }
        const result = await refreshUserToken(refreshToken);
        res.cookie(refreshCookieName, result.refreshToken, getRefreshCookieOptions());
        // Include menu on token refresh as well
        const menu = await menuService.getMenusForUser(result.user.id);
        res.json({
            accessToken: result.accessToken,
            user: result.user,
            menu,
        });
    }
    catch (err) {
        next(err);
    }
};
export const me = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith("Bearer ")) {
            res.status(401).json({
                success: false,
                message: "No access token",
            });
            return;
        }
        const token = authHeader.split(" ")[1];
        let payload;
        try {
            payload = verifyAccessToken(token);
        }
        catch (err) {
            // Distinguish an expired token from any other invalid token instead
            // of treating every verification failure as "expired" (the previous
            // `if (err)` check was always true, so "Invalid access token" was
            // unreachable dead code).
            const isExpired = err instanceof Error && err.name === "TokenExpiredError";
            res.status(401).json({
                success: false,
                message: isExpired ? "Access token expired" : "Invalid access token",
            });
            return;
        }
        const user = await prisma.user.findUnique({
            where: { id: payload.id },
            select: safeUserSelect,
        });
        if (!user) {
            res.status(404).json({
                success: false,
                message: "User not found",
            });
            return;
        }
        if (user.status !== "ACTIVE") {
            res.status(403).json({
                success: false,
                message: "Account not active",
            });
            return;
        }
        if (user.tokenVersion !== payload.tokenVersion) {
            res.status(401).json({
                success: false,
                message: "Token has been revoked",
            });
            return;
        }
        const menu = await menuService.getMenusForUser(user.id);
        res.json({
            success: true,
            user: {
                ...user,
                role: getPrimaryRole(user.userRoles),
            },
            menu,
        });
    }
    catch (err) {
        next(err);
    }
};
//# sourceMappingURL=auth.controller.js.map