import bcrypt from "bcrypt";
import crypto from "node:crypto";
import prisma from "../lib/prisma.js";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, } from "../utils/jwt.js";
import { normalizeEmail, safeUserSelect, getPrimaryRole } from "../utils/rbac.js";
import { getRefreshSessionExpiry, hashToken } from "../utils/session.js";
// refreshUserToken only needs id/role/status/tokenVersion to re-issue
// tokens — it never reads the password, so it's excluded here. Pulling the
// password hash out of the DB on every refresh was unnecessary exposure of
// sensitive data through the application layer.
const refreshLookupSelect = {
    id: true,
    name: true,
    email: true,
    status: true,
    tokenVersion: true,
    userRoles: {
        select: {
            role: {
                select: {
                    name: true,
                },
            },
        },
    },
};
const buildAuthPayload = async (user) => {
    const sessionId = crypto.randomUUID();
    const refreshToken = generateRefreshToken({
        id: user.id,
        sessionId,
        tokenVersion: user.tokenVersion,
    });
    await prisma.refreshSession.create({
        data: {
            id: sessionId,
            userId: user.id,
            tokenHash: hashToken(refreshToken),
            expiresAt: getRefreshSessionExpiry(),
        },
    });
    return {
        accessToken: generateAccessToken({
            id: user.id,
            role: user.role,
            tokenVersion: user.tokenVersion,
        }),
        refreshToken,
    };
};
export const registerUser = async (data) => {
    const existing = await prisma.user.findUnique({
        where: {
            email: normalizeEmail(data.email),
        },
    });
    if (existing) {
        throw new Error("Email already exists");
    }
    const studentRole = await prisma.rbacRole.findUnique({
        where: { code: "STUDENT" },
    });
    if (!studentRole) {
        throw new Error("Default student role is missing");
    }
    const password = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
        data: {
            name: data.name,
            email: normalizeEmail(data.email),
            password,
            status: "PENDING",
            userRoles: {
                create: [{ roleId: studentRole.id }],
            },
        },
        select: safeUserSelect,
    });
    return {
        ...user,
        role: getPrimaryRole(user.userRoles),
    };
};
export const loginUser = async (email, password) => {
    const user = await prisma.user.findUnique({
        where: {
            email: normalizeEmail(email),
        },
        select: {
            id: true,
            name: true,
            email: true,
            password: true,
            status: true,
            tokenVersion: true,
            userRoles: {
                select: {
                    role: {
                        select: {
                            name: true,
                        },
                    },
                },
            },
        },
    });
    if (!user)
        throw new Error("Invalid credentials");
    const match = await bcrypt.compare(password, user.password);
    if (!match)
        throw new Error("Invalid credentials");
    if (user.status !== "ACTIVE")
        throw new Error("Account not approved");
    const role = getPrimaryRole(user.userRoles);
    const tokens = await buildAuthPayload({
        id: user.id,
        role,
        tokenVersion: user.tokenVersion,
    });
    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role,
            status: user.status,
        },
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
    };
};
export const refreshUserToken = async (refreshToken) => {
    const decoded = verifyRefreshToken(refreshToken);
    const session = await prisma.refreshSession.findUnique({
        where: {
            id: decoded.sessionId,
        },
    });
    if (!session ||
        session.userId !== decoded.id ||
        session.revokedAt !== null ||
        session.expiresAt <= new Date() ||
        session.tokenHash !== hashToken(refreshToken)) {
        const error = new Error("Invalid refresh token");
        Object.assign(error, { status: 401 });
        throw error;
    }
    const user = await prisma.user.findUnique({
        where: {
            id: decoded.id,
        },
        select: refreshLookupSelect,
    });
    if (!user ||
        user.status !== "ACTIVE" ||
        user.tokenVersion !== decoded.tokenVersion) {
        await prisma.refreshSession.update({
            where: {
                id: session.id,
            },
            data: {
                revokedAt: new Date(),
            },
        });
        const error = new Error("Invalid refresh token");
        Object.assign(error, { status: 401 });
        throw error;
    }
    // Rotate the refresh token: revoke the used one and issue a new session.
    await prisma.refreshSession.update({
        where: {
            id: session.id,
        },
        data: {
            revokedAt: new Date(),
        },
    });
    const role = getPrimaryRole(user.userRoles);
    const tokens = await buildAuthPayload({
        id: user.id,
        role,
        tokenVersion: user.tokenVersion,
    });
    return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role,
            status: user.status,
        },
    };
};
export const revokeRefreshSession = async (refreshToken) => {
    if (!refreshToken) {
        return;
    }
    try {
        const decoded = verifyRefreshToken(refreshToken);
        await prisma.refreshSession.updateMany({
            where: {
                id: decoded.sessionId,
                userId: decoded.id,
                tokenHash: hashToken(refreshToken),
                revokedAt: null,
            },
            data: {
                revokedAt: new Date(),
            },
        });
    }
    catch {
        return;
    }
};
//# sourceMappingURL=auth.service.js.map