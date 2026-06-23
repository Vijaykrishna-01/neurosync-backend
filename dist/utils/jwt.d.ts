export declare const generateAccessToken: (payload: {
    id: number;
    role: string;
    tokenVersion: number;
}) => string;
export declare const generateRefreshToken: (payload: {
    id: number;
    sessionId: string;
    tokenVersion: number;
}) => string;
export declare const verifyAccessToken: (token: string) => {
    id: number;
    role: string;
    tokenVersion: number;
};
export declare const verifyRefreshToken: (token: string) => {
    id: number;
    sessionId: string;
    tokenVersion: number;
};
//# sourceMappingURL=jwt.d.ts.map