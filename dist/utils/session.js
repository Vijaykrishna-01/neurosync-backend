import crypto from "node:crypto";
export const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
export const getRefreshSessionExpiry = () => {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    return expiresAt;
};
//# sourceMappingURL=session.js.map