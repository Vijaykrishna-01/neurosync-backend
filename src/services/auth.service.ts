import bcrypt from "bcrypt";
import crypto from "node:crypto";
import type { LoginInput, RegisterInput } from "../models/auth.model.js";
import prisma from "../lib/prisma.js";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../utils/jwt.js";
import { normalizeEmail, safeUserSelect } from "../utils/rbac.js";
import { getRefreshSessionExpiry, hashToken } from "../utils/session.js";

const prismaClient = prisma as typeof prisma & {
    refreshSession: {
        create: (args: unknown) => Promise<unknown>;
        findUnique: (args: unknown) => Promise<any>;
        update: (args: unknown) => Promise<unknown>;
        updateMany: (args: unknown) => Promise<unknown>;
    };
    user: {
        findUnique: (args: unknown) => Promise<any>;
        create: (args: unknown) => Promise<any>;
    };
};

const accessTokenUser = {
    id: true,
    name: true,
    email: true,
    password: true,
    role: true,
    status: true,
    tokenVersion: true,
} as const;

const buildAuthPayload = async (user: {
    id: number;
    role: string;
    tokenVersion: number;
}) => {
    const sessionId = crypto.randomUUID();
    const refreshToken = generateRefreshToken({
        id: user.id,
        sessionId,
        tokenVersion: user.tokenVersion,
    });

    await prismaClient.refreshSession.create({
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

export const registerUser = async (data: RegisterInput) => {


    const existing =
        await prisma.user.findUnique({
        await prismaClient.user.findUnique({
            where: {
                email: normalizeEmail(data.email)
            }
        });


    if (existing) {

        throw new Error("Email already exists");

    }



    const password =
        await bcrypt.hash(data.password, 10);



    const user =
        await prismaClient.user.create({

            data: {

                name: data.name,

                email: normalizeEmail(data.email),

                password,

                role: "STUDENT",

                status: "PENDING"

            },
            select: safeUserSelect
        });



    return user;


};





export const loginUser = async (
    email: LoginInput["email"],
    password: LoginInput["password"]
) => {


    const user =
        await prismaClient.user.findUnique({

            where: {
                email: normalizeEmail(email)
            }

        });


    if (!user)
        throw new Error("Invalid credentials");



    const match =
        await bcrypt.compare(
            password,
            user.password
        );


    if (!match)
        throw new Error("Invalid credentials");



    if (user.status !== "ACTIVE")
        throw new Error(
            "Account not approved"
        );



    const tokens = await buildAuthPayload({
        id: user.id,
        role: user.role,
        tokenVersion: user.tokenVersion,
    });



    return {

        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status,
        },

        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken

    };


};

export const refreshUserToken = async (refreshToken: string) => {
    const decoded = verifyRefreshToken(refreshToken);

    const session = await prismaClient.refreshSession.findUnique({
        where: {
            id: decoded.sessionId,
        },
    });

    if (
        !session ||
        session.userId !== decoded.id ||
        session.revokedAt !== null ||
        session.expiresAt <= new Date() ||
        session.tokenHash !== hashToken(refreshToken)
    ) {
        const error = new Error("Invalid refresh token");
        Object.assign(error, { status: 401 });
        throw error;
    }

    const user = await prismaClient.user.findUnique({
        where: {
            id: decoded.id,
        },
        select: accessTokenUser,
    });

    if (!user || user.status !== "ACTIVE" || user.tokenVersion !== decoded.tokenVersion) {
        await prismaClient.refreshSession.update({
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

    await prismaClient.refreshSession.update({
        where: {
            id: session.id,
        },
        data: {
            revokedAt: new Date(),
        },
    });

    const tokens = await buildAuthPayload({
        id: user.id,
        role: user.role,
        tokenVersion: user.tokenVersion,
    });

    return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status,
        },
    };
};

export const revokeRefreshSession = async (refreshToken?: string) => {
    if (!refreshToken) {
        return;
    }

    try {
        const decoded = verifyRefreshToken(refreshToken);

        await prismaClient.refreshSession.updateMany({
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
