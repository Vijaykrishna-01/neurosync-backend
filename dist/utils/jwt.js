import jwt from "jsonwebtoken";
const getRequiredSecret = (name, fallbackName) => {
    const secret = process.env[name] ?? (fallbackName ? process.env[fallbackName] : undefined);
    if (!secret) {
        throw new Error(`${name} is not configured`);
    }
    return secret;
};
const getAccessTokenSecret = () => getRequiredSecret("JWT_SECRET");
const getRefreshTokenSecret = () => getRequiredSecret("JWT_REFRESH_SECRET", "JWT_SECRET");
export const generateAccessToken = (payload) => {
    return jwt.sign(payload, getAccessTokenSecret(), {
        expiresIn: "1h"
    });
};
export const generateRefreshToken = (payload) => jwt.sign(payload, getRefreshTokenSecret(), {
    expiresIn: "7d",
});
export const verifyAccessToken = (token) => jwt.verify(token, getAccessTokenSecret());
export const verifyRefreshToken = (token) => jwt.verify(token, getRefreshTokenSecret());
//# sourceMappingURL=jwt.js.map