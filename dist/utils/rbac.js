export const roleHierarchy = {
    SUPERADMIN: 4,
    ADMIN: 3,
    TEACHER: 2,
    REVIEWER: 1,
    STUDENT: 1,
};
export const managerRoles = ["SUPERADMIN", "ADMIN", "TEACHER"];
export const normalizeEmail = (email) => email.trim().toLowerCase();
export const isHigherRole = (actorRole, targetRole) => (roleHierarchy[actorRole] ?? 0) > (roleHierarchy[targetRole] ?? 0);
export const assertCanManageRole = (actorRole, targetRole) => {
    if (!isHigherRole(actorRole, targetRole)) {
        const error = new Error("You cannot manage users with equal or higher roles");
        Object.assign(error, { status: 403 });
        throw error;
    }
};
export const assertActiveUser = (status) => {
    if (status !== "ACTIVE") {
        const error = new Error("Account is not active");
        Object.assign(error, { status: 403 });
        throw error;
    }
};
export const safeUserSelect = {
    id: true,
    name: true,
    email: true,
    status: true,
    tokenVersion: true,
    createdById: true,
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
export const getPrimaryRole = (userRoles) => {
    if (!userRoles || userRoles.length === 0) {
        return "STUDENT";
    }
    const sorted = userRoles
        .map((ur) => ur.role.name)
        .sort((a, b) => roleHierarchy[b] - roleHierarchy[a]);
    return sorted[0] ?? "STUDENT";
};
//# sourceMappingURL=rbac.js.map