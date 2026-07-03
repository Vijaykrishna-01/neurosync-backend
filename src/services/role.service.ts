// src/services/role.service.ts
import prisma from "../lib/prisma.js";
import { AppError } from "../middlewares/error.middleware.js";
import type {
  CreateRoleInput,
  UpdateRoleInput,
  AssignRolesToUserInput,
  AssignUsersToRoleInput,
} from "../models/role.model.js";
import { Prisma } from "@prisma/client";

export class RoleService {
  // ── CRUD ───────────────────────────────────────────────────

  async createRole(data: CreateRoleInput) {
    const existing = await prisma.rbacRole.findUnique({
      where: { name: data.name },
    });
    if (existing) throw new AppError(`Role "${data.name}" already exists`, 409);

    const createData: Prisma.RbacRoleCreateInput = {
      name: data.name,
      label: data.label,
      code: data.name,
      description: data.description ?? null,
      isActive: data.isActive ?? true,
    };

    return prisma.rbacRole.create({ data: createData });
  }

  async updateRole(id: number, data: UpdateRoleInput) {
    const role = await this.findRoleOrThrow(id);

    // System roles can only have their label/description updated — name and
    // isActive are locked so the app never ends up without ADMIN / USER roles.
    if (role.isSystem && data.isActive === false) {
      throw new AppError("System roles cannot be deactivated", 400);
    }

    const updateData: Prisma.RbacRoleUpdateInput = {};
    if (data.label !== undefined) updateData.label = data.label;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    return prisma.rbacRole.update({ where: { id }, data: updateData });
  }

  async deleteRole(id: number) {
    const role = await this.findRoleOrThrow(id);

    if (role.isSystem) {
      throw new AppError("System roles cannot be deleted", 400);
    }

    // Check if any users currently hold this role
    const userCount = await prisma.userRole.count({ where: { roleId: id } });
    if (userCount > 0) {
      throw new AppError(
        `Cannot delete role — ${userCount} user(s) are currently assigned to it. Reassign them first.`,
        400,
      );
    }

    await prisma.rbacRole.delete({ where: { id } });
  }

  async getAllRoles() {
    return prisma.rbacRole.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { userRoles: true, roleMenus: true },
        },
      },
    });
  }

  async getRoleById(id: number) {
    const role = await prisma.rbacRole.findUnique({
      where: { id },
      include: {
        roleMenus: {
          include: {
            menu: {
              select: { id: true, name: true, slug: true, parentId: true },
            },
          },
        },
        _count: { select: { userRoles: true } },
      },
    });
    if (!role) throw new AppError("Role not found", 404);
    return role;
  }

  // ── User ↔ Role Assignment ─────────────────────────────────

  /**
   * Replace ALL roles for a given user (full replace strategy).
   */
  async assignRolesToUser(userId: number, data: AssignRolesToUserInput) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError("User not found", 404);

    // Validate all roleIds exist and are active
    const roles = await prisma.rbacRole.findMany({
      where: { id: { in: data.roleIds }, isActive: true },
    });
    if (roles.length !== data.roleIds.length) {
      throw new AppError("One or more role IDs are invalid or inactive", 400);
    }

    await prisma.$transaction([
      prisma.userRole.deleteMany({ where: { userId } }),
      prisma.userRole.createMany({
        data: data.roleIds.map((roleId) => ({ userId, roleId })),
        skipDuplicates: true,
      }),
    ]);

    return this.getUserRoles(userId);
  }

  /**
   * Assign a single role to multiple users at once (admin bulk assign).
   */
  async assignUsersToRole(roleId: number, data: AssignUsersToRoleInput) {
    await this.findRoleOrThrow(roleId);

    const users = await prisma.user.findMany({
      where: { id: { in: data.userIds } },
    });
    if (users.length !== data.userIds.length) {
      throw new AppError("One or more user IDs are invalid", 400);
    }

    await prisma.userRole.createMany({
      data: data.userIds.map((userId) => ({ userId, roleId })),
      skipDuplicates: true,
    });

    return this.getRoleUsers(roleId);
  }

  /**
   * Remove specific roles from a user.
   * Guards against leaving the user with zero roles.
   */
  async removeRolesFromUser(userId: number, roleIds: number[]) {
    // Only count roles the user actually holds among the ones requested for
    // removal — the previous version subtracted roleIds.length from the
    // user's *total* role count even if some of those IDs weren't assigned
    // to the user at all, which could incorrectly block (or wrongly allow)
    // the removal depending on how many unrelated IDs were passed in.
    const matchingCount = await prisma.userRole.count({
      where: { userId, roleId: { in: roleIds } },
    });
    const currentCount = await prisma.userRole.count({ where: { userId } });

    if (currentCount - matchingCount < 1) {
      throw new AppError("User must have at least one role", 400);
    }

    await prisma.userRole.deleteMany({
      where: { userId, roleId: { in: roleIds } },
    });
  }

  /**
   * Remove a role from specific users (bulk unassign from role's side).
   */
  async removeUsersFromRole(roleId: number, userIds: number[]) {
    await prisma.userRole.deleteMany({
      where: { roleId, userId: { in: userIds } },
    });
  }

  async getUserRoles(userId: number) {
    const userRoles = await prisma.userRole.findMany({
      where: { userId },
      include: {
        role: {
          select: {
            id: true,
            name: true,
            label: true,
            description: true,
            isActive: true,
          },
        },
      },
    });
    return userRoles.map((ur) => ur.role);
  }

  async getRoleUsers(roleId: number) {
    await this.findRoleOrThrow(roleId);

    const userRoles = await prisma.userRole.findMany({
      where: { roleId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
      orderBy: { assignedAt: "desc" },
    });

    return userRoles.map((ur) => ({
      ...ur.user,
      assignedAt: ur.assignedAt,
    }));
  }

  // ── Private ────────────────────────────────────────────────

  private async findRoleOrThrow(id: number) {
    const role = await prisma.rbacRole.findUnique({ where: { id } });
    if (!role) throw new AppError("Role not found", 404);
    return role;
  }
}

export const roleService = new RoleService();