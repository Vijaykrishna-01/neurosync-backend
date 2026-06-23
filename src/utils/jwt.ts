import jwt from "jsonwebtoken";

const getRequiredSecret = (name: string, fallbackName?: string) => {
    const secret = process.env[name] ?? (fallbackName ? process.env[fallbackName] : undefined);

    if (!secret) {
        throw new Error(`${name} is not configured`);
    }

    return secret;
};

const getAccessTokenSecret = () => getRequiredSecret("JWT_SECRET");
const getRefreshTokenSecret = () => getRequiredSecret("JWT_REFRESH_SECRET", "JWT_SECRET");

export const generateAccessToken = (payload: {
    id: number;
    role: string;
    tokenVersion: number;
}) => {

    return jwt.sign(
        payload,
        getAccessTokenSecret(),
        {
            expiresIn: "1h"
        }

    )

};

export const generateRefreshToken = (payload: {
    id: number;
    sessionId: string;
    tokenVersion: number;
}) =>
    jwt.sign(payload, getRefreshTokenSecret(), {
        expiresIn: "7d",
    });

export const verifyAccessToken = (token: string) =>
    jwt.verify(token, getAccessTokenSecret()) as {
        id: number;
        role: string;
        tokenVersion: number;
    };

export const verifyRefreshToken = (token: string) =>
    jwt.verify(token, getRefreshTokenSecret()) as {
        id: number;
        sessionId: string;
        tokenVersion: number;
    };
