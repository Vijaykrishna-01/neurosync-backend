export const authorizeRoles = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role))
        return res.status(403)
            .json({
            message: "Forbidden"
        });
    next();
};
export const allowRoles = authorizeRoles;
//# sourceMappingURL=role.middleware.js.map