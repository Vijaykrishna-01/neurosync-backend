
// src/controllers/role.controller.ts
import type { Request, Response, NextFunction } from "express";
import { roleService } from "../services/role.service.js";
import {
  CreateRoleSchema,
  UpdateRoleSchema,
  AssignRolesToUserSchema,
  AssignUsersToRoleSchema,
} from "../models/role.model.js";
import { AppError } from "../middlewares/error.middleware.js";

export class RoleController {
  // ── CRUD ───────────────────────────────────────────────────

  /**
   * POST /api/roles
   * Create a new role
   */
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = CreateRoleSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = (parsed as any).error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }
      const role = await roleService.createRole(parsed.data);
      res.status(201).json({ success: true, data: role });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PUT /api/roles/:id
   * Update label / description / isActive
   */
  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = this.parseId(String(req.params.id));
      const parsed = UpdateRoleSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }
      const role = await roleService.updateRole(id, parsed.data);
      res.json({ success: true, data: role });
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/roles/:id
   * Delete a non-system role that has no users assigned
   */
  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const id = this.parseId(String(req.params.id));
      await roleService.deleteRole(id);
      res.json({ success: true, message: "Role deleted successfully" });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/roles
   * List all roles with user count and menu count
   */
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const roles = await roleService.getAllRoles();
      res.json({ success: true, data: roles });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/roles/:id
   * Get a single role with its assigned menus and user count
   */
  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = this.parseId(String(req.params.id));
      const role = await roleService.getRoleById(id);
      res.json({ success: true, data: role });
    } catch (err) {
      next(err);
    }
  }

  // ── Role ↔ User Assignment ─────────────────────────────────

  /**
   * GET /api/roles/:id/users
   * List all users assigned to this role
   */
  async getRoleUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const id = this.parseId(String(req.params.id));
      const users = await roleService.getRoleUsers(id);
      res.json({ success: true, data: users });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/roles/:id/users
   * Assign this role to multiple users (bulk assign from role side)
   */
  async assignUsersToRole(req: Request, res: Response, next: NextFunction) {
    try {
      const id = this.parseId(String(req.params.id));
      const parsed = AssignUsersToRoleSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }
      const users = await roleService.assignUsersToRole(id, parsed.data);
      res.json({
        success: true,
        message: "Users assigned to role successfully",
        data: users,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/roles/:id/users
   * Remove specific users from this role
   * Body: { userIds: number[] }
   */
  async removeUsersFromRole(req: Request, res: Response, next: NextFunction) {
    try {
      const id = this.parseId(String(req.params.id));
      const parsed = AssignUsersToRoleSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }
      await roleService.removeUsersFromRole(id, parsed.data.userIds);
      res.json({ success: true, message: "Users removed from role successfully" });
    } catch (err) {
      next(err);
    }
  }

  // ── User-centric Role Assignment ───────────────────────────

  /**
   * GET /api/roles/users/:userId
   * Get all roles assigned to a specific user
   */
  async getUserRoles(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.parseId(String(req.params.userId));
      const roles = await roleService.getUserRoles(userId);
      res.json({ success: true, data: roles });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PUT /api/roles/users/:userId/assign
   * Replace ALL roles for a user (full replace)
   * Body: { roleIds: number[] }
   */
  async assignRolesToUser(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.parseId(String(req.params.userId));
      const parsed = AssignRolesToUserSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }
      const roles = await roleService.assignRolesToUser(userId, parsed.data);
      res.json({
        success: true,
        message: "Roles assigned to user successfully",
        data: roles,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/roles/users/:userId/remove
   * Remove specific roles from a user
   * Body: { roleIds: number[] }
   */
  async removeRolesFromUser(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.parseId(String(req.params.userId));
      const parsed = AssignRolesToUserSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }
      await roleService.removeRolesFromUser(userId, parsed.data.roleIds);
      res.json({ success: true, message: "Roles removed from user successfully" });
    } catch (err) {
      next(err);
    }
  }

  // ── Private ────────────────────────────────────────────────

  private parseId(param: string): number {
    const id = parseInt(param);
    if (isNaN(id)) throw new AppError("Invalid ID", 400);
    return id;
  }
}

export const roleController = new RoleController();