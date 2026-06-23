const isProduction = process.env.NODE_ENV === "production";
export const refreshCookieName = "neurosync_refresh_token";
export const getRefreshCookieOptions = () => ({
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
});
//# sourceMappingURL=cookies.js.map