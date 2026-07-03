// src/controllers/menu.controller.ts
import type { Request, Response, NextFunction } from "express";
import { menuService } from "../services/menu.service.js";
import {
  CreateMenuSchema,
  UpdateMenuSchema,
  AssignMenusToRoleSchema,
  ReorderMenuSchema,
} from "../models/menu.model.js";
import { AppError } from "../middlewares/error.middleware.js";

export class MenuController {
  // ── Admin: CRUD ────────────────────────────────────────────

  /**
   * POST /api/menus
   * Create a new menu item (admin only)
   */
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = CreateMenuSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }
      const menu = await menuService.createMenu(parsed.data);
      res.status(201).json({ success: true, data: menu });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PUT /api/menus/:id
   * Update a menu item (admin only)
   */
  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(String(req.params.id));
      if (isNaN(id)) throw new AppError("Invalid menu ID", 400);

      const parsed = UpdateMenuSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }

      const menu = await menuService.updateMenu(id, parsed.data);
      res.json({ success: true, data: menu });
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/menus/:id
   * Delete a menu item (admin only)
   */
  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(String(req.params.id));
      if (isNaN(id)) throw new AppError("Invalid menu ID", 400);

      await menuService.deleteMenu(id);
      res.json({ success: true, message: "Menu deleted successfully" });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/menus
   * Get all menus (flat list with role assignments) — admin panel
   */
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const menus = await menuService.getAllMenus();
      res.json({ success: true, data: menus });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/menus/:id
   * Get a single menu by ID
   */
  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(String(req.params.id));
      if (isNaN(id)) throw new AppError("Invalid menu ID", 400);

      const menu = await menuService.getMenuById(id);
      res.json({ success: true, data: menu });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /api/menus/reorder
   * Bulk update sortOrder values
   */
  async reorder(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = ReorderMenuSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }
      await menuService.reorderMenus(parsed.data);
      res.json({ success: true, message: "Menus reordered successfully" });
    } catch (err) {
      next(err);
    }
  }

  // ── Role–Menu Assignment ───────────────────────────────────

  /**
   * PUT /api/menus/roles/:roleId/assign
   * Replace ALL menus assigned to a role (full replace)
   */
  async assignToRole(req: Request, res: Response, next: NextFunction) {
    try {
      const roleId = parseInt(String(req.params.roleId));
      if (isNaN(roleId)) throw new AppError("Invalid role ID", 400);

      const parsed = AssignMenusToRoleSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }

      const tree = await menuService.assignMenusToRole(roleId, parsed.data);
      res.json({
        success: true,
        message: "Menus assigned to role successfully",
        data: tree,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/menus/roles/:roleId/add
   * Append additional menus to a role (non-destructive)
   */
  async addToRole(req: Request, res: Response, next: NextFunction) {
    try {
      const roleId = parseInt(String(req.params.roleId));
      if (isNaN(roleId)) throw new AppError("Invalid role ID", 400);

      const parsed = AssignMenusToRoleSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }

      const tree = await menuService.addMenusToRole(roleId, parsed.data.menuIds);
      res.json({ success: true, data: tree });
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/menus/roles/:roleId/remove
   * Remove specific menus from a role
   */
  async removeFromRole(req: Request, res: Response, next: NextFunction) {
    try {
      const roleId = parseInt(String(req.params.roleId));
      if (isNaN(roleId)) throw new AppError("Invalid role ID", 400);

      const parsed = AssignMenusToRoleSchema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error?.issues?.[0]?.message ?? "Invalid input";
        throw new AppError(msg, 400);
      }

      await menuService.removeMenusFromRole(roleId, parsed.data.menuIds);
      res.json({ success: true, message: "Menus removed from role successfully" });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/menus/roles/:roleId
   * Get the menu tree for a specific role (admin preview)
   */
  async getByRole(req: Request, res: Response, next: NextFunction) {
    try {
      const roleId = parseInt(String(req.params.roleId));
      if (isNaN(roleId)) throw new AppError("Invalid role ID", 400);

      const tree = await menuService.getMenusForRole(roleId);
      res.json({ success: true, data: tree });
    } catch (err) {
      next(err);
    }
  }

  // ── Authenticated User ─────────────────────────────────────

  /**
   * GET /api/menus/my-menus
   * Returns the nested menu tree for the currently logged-in user
   * based on their assigned role(s)
   */
  async getMyMenus(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw new AppError("Unauthorized", 401);

      const tree = await menuService.getMenusForUser(userId);
      res.json({ success: true, data: tree });
    } catch (err) {
      next(err);
    }
  }
}

export const menuController = new MenuController();