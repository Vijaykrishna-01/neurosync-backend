import bcrypt from "bcrypt";
import prisma from "../lib/prisma.js";
import { assertCanManageRole, managerRoles, normalizeEmail, safeUserSelect, getPrimaryRole, } from "../utils/rbac.js";
const parseUserId = (id) => {
    const parsedId = Number.parseInt(id, 10);
    if (Number.isNaN(parsedId)) {
        const error = new Error("Invalid user id");
        Object.assign(error, { status: 400 });
        throw error;
    }
    return parsedId;
};
const assertManager = (role) => {
    if (!managerRoles.includes(role)) {
        const error = new Error("Forbidden");
        Object.assign(error, { status: 403 });
        throw error;
    }
};
const getTargetUser = async (id) => {
    return await prisma.user.findUnique({
        where: {
            id: parseUserId(id),
        },
        include: {
            userRoles: {
                select: {
                    role: {
                        select: { name: true },
                    },
                },
            },
        },
    });
};
// CREATE USER
export const createUser = async (actor, data) => {
    assertManager(actor.role);
    const targetRole = data.role ?? "STUDENT";
    assertCanManageRole(actor.role, targetRole);
    const hashedPassword = await bcrypt.hash(data.password, 10);
    const createData = {
        name: data.name,
        email: normalizeEmail(data.email),
        password: hashedPassword,
        role: targetRole,
        status: "PENDING",
        createdById: actor.id,
    };
    return await prisma.user.create({
        data: createData,
        select: safeUserSelect,
    });
};
// GET ALL USERS
export const getUsers = async () => {
    return await prisma.user.findMany({
        select: safeUserSelect,
    });
};
// GET SINGLE USER
export const getUserById = async (actor, id) => {
    if (actor.id !== parseUserId(id) && !managerRoles.includes(actor.role)) {
        const error = new Error("Forbidden");
        Object.assign(error, { status: 403 });
        throw error;
    }
    return await prisma.user.findUnique({
        where: {
            id: parseUserId(id),
        },
        select: safeUserSelect,
    });
};
// UPDATE USER
export const updateUser = async (actor, id, data) => {
    const targetUser = await getTargetUser(id);
    if (!targetUser) {
        const error = new Error("User not found");
        Object.assign(error, { status: 404 });
        throw error;
    }
    const isSelf = actor.id === targetUser.id;
    if (!isSelf) {
        assertManager(actor.role);
        assertCanManageRole(actor.role, getPrimaryRole(targetUser.userRoles));
        if (data.role !== undefined) {
            assertCanManageRole(actor.role, data.role);
        }
    }
    if (isSelf && (data.role !== undefined || data.status !== undefined)) {
        const error = new Error("You cannot change your own role or status");
        Object.assign(error, { status: 403 });
        throw error;
    }
    const updateData = {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.email !== undefined ? { email: normalizeEmail(data.email) } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.password !== undefined ? { password: data.password } : {}),
    };
    if (data.password !== undefined) {
        updateData.password = await bcrypt.hash(data.password, 10);
    }
    const shouldRevokeTokens = (data.role !== undefined && data.role !== getPrimaryRole(targetUser.userRoles)) ||
        (data.status !== undefined && data.status !== targetUser.status);
    return await prisma.user.update({
        where: {
            id: parseUserId(id),
        },
        data: {
            ...updateData,
            ...(shouldRevokeTokens ? { tokenVersion: { increment: 1 } } : {}),
        },
        select: safeUserSelect,
    });
};
// DELETE USER
export const deleteUser = async (actor, id) => {
    assertManager(actor.role);
    const targetUser = await getTargetUser(id);
    if (!targetUser) {
        const error = new Error("User not found");
        Object.assign(error, { status: 404 });
        throw error;
    }
    if (actor.id === targetUser.id) {
        const error = new Error("You cannot delete your own account");
        Object.assign(error, { status: 403 });
        throw error;
    }
    assertCanManageRole(actor.role, getPrimaryRole(targetUser.userRoles));
    return await prisma.user.delete({
        where: {
            id: parseUserId(id),
        },
        select: safeUserSelect,
    });
};
// export const approveUser = async (actor: Express.UserContext, id: string) => {
//   assertManager(actor.role);
//   const targetUser = await getTargetUser(id);
//   if (!targetUser) {
//     const error = new Error("User not found");
//     Object.assign(error, { status: 404 });
//     throw error;
//   }
//   assertCanManageRole(actor.role, targetUser.role);
//   if (targetUser.status === "ACTIVE") {
//     const error = new Error("User is already active");
//     Object.assign(error, { status: 409 });
//     throw error;
//   }
//   if (targetUser.status === "SUSPENDED") {
//     const error = new Error("Suspended users cannot be approved directly");
//     Object.assign(error, { status: 409 });
//     throw error;
//   }
//   return await prisma.user.update({
//     where: {
//       id: targetUser.id,
//     },
//     data: {
//       status: "ACTIVE",
//       tokenVersion: {
//         increment: 1,
//       },
//     },
//     select: safeUserSelect,
//   });
// };
export const approveUser = async (actor, id, role) => {
    assertManager(actor.role);
    const targetUser = await getTargetUser(id);
    if (!targetUser) {
        const error = new Error("User not found");
        Object.assign(error, { status: 404 });
        throw error;
    }
    assertCanManageRole(actor.role, getPrimaryRole(targetUser.userRoles));
    if (targetUser.status === "ACTIVE") {
        const error = new Error("User is already active");
        Object.assign(error, { status: 409 });
        throw error;
    }
    if (targetUser.status === "SUSPENDED") {
        const error = new Error("Suspended users cannot be approved directly");
        Object.assign(error, { status: 409 });
        throw error;
    }
    // If changing role, ensure actor can assign it
    if (role) {
        assertCanManageRole(actor.role, role);
    }
    // Activate user and increment token version
    await prisma.user.update({
        where: { id: targetUser.id },
        data: {
            status: "ACTIVE",
            approvedById: actor.id,
            tokenVersion: { increment: 1 },
        },
    });
    // If role change requested, replace userRoles
    if (role) {
        const roleRecord = await prisma.rbacRole.findUnique({ where: { code: role } });
        if (!roleRecord) {
            const error = new Error("Role not found");
            Object.assign(error, { status: 404 });
            throw error;
        }
        await prisma.userRole.deleteMany({ where: { userId: targetUser.id } });
        await prisma.userRole.create({ data: { userId: targetUser.id, roleId: roleRecord.id } });
    }
    return prisma.user.findUnique({
        where: { id: targetUser.id },
        select: {
            ...safeUserSelect,
            approvedBy: { select: { id: true, name: true } },
        },
    });
};
//# sourceMappingURL=user.service.js.map