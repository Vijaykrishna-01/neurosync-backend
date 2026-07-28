// src/services/menu.service.ts
import type { Menu } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { AppError } from "../middlewares/error.middleware.js";
import type {
  CreateMenuInput,
  UpdateMenuInput,
  AssignMenusToRoleInput,
  ReorderMenuInput,
  MenuTreeNode,
} from "../models/menu.model.js";

// ─── Helpers ─────────────────────────────────────────────────

/**
 * Converts a flat list of menus (all parentId-aware) into a nested tree.
 * Only includes top-level menus (parentId === null) as roots.
 */
function buildTree(flatMenus: Menu[]): MenuTreeNode[] {
  const map = new Map<number, MenuTreeNode>();

  // First pass: build map
  for (const m of flatMenus) {
    map.set(m.id, {
      id: m.id,
      name: m.name,
      slug: m.slug,
      path: m.path,
      icon: m.icon,
      target: m.target as "SELF" | "BLANK",
      sortOrder: m.sortOrder,
      children: [],
    });
  }

  const roots: MenuTreeNode[] = [];

  // Second pass: link children to parents
  for (const m of flatMenus) {
    const node = map.get(m.id)!;
    if (m.parentId === null) {
      roots.push(node);
    } else {
      const parent = map.get(m.parentId);
      if (parent) {
        parent.children.push(node);
      }
    }
  }

  // Sort each level by sortOrder
  const sortNodes = (nodes: MenuTreeNode[]) => {
    nodes.sort((a, b) => a.sortOrder - b.sortOrder);
    nodes.forEach((n) => sortNodes(n.children));
  };
  sortNodes(roots);

  return roots;
}

// ─── Service ─────────────────────────────────────────────────

export class MenuService {
  // ── Admin: CRUD ────────────────────────────────────────────

  async createMenu(data: CreateMenuInput) {
    const { roleMenuPermissions, ...menuData } = data;

    // Validate parent exists if provided
    if (menuData.parentId) {
      const parent = await prisma.menu.findUnique({
        where: { id: data.parentId },
      });
      if (!parent) throw new AppError("Parent menu not found", 404);
      // Prevent nesting beyond 2 levels (parent must be a root menu)
      if (parent.parentId !== null) {
        throw new AppError(
          "Submenus cannot have their own submenus (max 2 levels)",
          400,
        );
      }
    }

    const existing = await prisma.menu.findUnique({
      where: { slug: menuData.slug },
    });
    if (existing)
      throw new AppError("A menu with this slug already exists", 409);

    const createdMenu = await prisma.menu.create({ data: menuData as any });
    await this.syncRoleMenuPermissions(
      createdMenu.id,
      roleMenuPermissions?.map((item) => item.roleId) ?? [],
    );

    return prisma.menu.findUnique({
      where: { id: createdMenu.id },
      include: { roleMenuPermissions: { select: { roleId: true } } },
    });
  }

  async updateMenu(id: number, data: UpdateMenuInput) {
    const { roleMenuPermissions, ...menuData } = data;
    await this.findMenuOrThrow(id);

    if (menuData.slug) {
      const conflict = await prisma.menu.findFirst({
        where: { slug: menuData.slug, NOT: { id } },
      });
      if (conflict)
        throw new AppError("A menu with this slug already exists", 409);
    }

    if (data.parentId) {
      const parent = await prisma.menu.findUnique({
        where: { id: data.parentId },
      });
      if (!parent) throw new AppError("Parent menu not found", 404);
      if (parent.parentId !== null) {
        throw new AppError(
          "Submenus cannot have their own submenus (max 2 levels)",
          400,
        );
      }
      if (menuData.parentId === id)
        throw new AppError("A menu cannot be its own parent", 400);
    }

    const updatedMenu = await prisma.menu.update({
      where: { id },
      data: menuData as any,
    });

    if (roleMenuPermissions !== undefined) {
      await this.syncRoleMenuPermissions(
        updatedMenu.id,
        roleMenuPermissions.map((item) => item.roleId),
      );
    }

    return prisma.menu.findUnique({
      where: { id: updatedMenu.id },
      include: { roleMenuPermissions: { select: { roleId: true } } },
    });
  }

  async deleteMenu(id: number) {
    await this.findMenuOrThrow(id);

    // Check for children
    const childCount = await prisma.menu.count({ where: { parentId: id } });
    if (childCount > 0) {
      throw new AppError(
        "Cannot delete a menu that has submenus. Delete submenus first.",
        400,
      );
    }

    await prisma.menu.delete({ where: { id } });
  }

  async getAllMenus() {
    return prisma.menu.findMany({
      orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }],
      include: {
        roleMenuPermissions: { select: { roleId: true } },
      },
    });
  }

  async getMenuById(id: number) {
    return this.findMenuOrThrow(id);
  }

  async reorderMenus(data: ReorderMenuInput) {
    const updates = data.items.map(({ id, sortOrder }) =>
      prisma.menu.update({ where: { id }, data: { sortOrder } }),
    );
    await prisma.$transaction(updates);
  }

  // ── Role–Menu Assignment ───────────────────────────────────

  async assignMenusToRole(roleId: number, data: AssignMenusToRoleInput) {
    const role = await prisma.rbacRole.findUnique({ where: { id: roleId } });
    if (!role) throw new AppError("Role not found", 404);

    // Verify all menuIds exist
    const menus = await prisma.menu.findMany({
      where: { id: { in: data.menuIds } },
    });
    if (menus.length !== data.menuIds.length) {
      throw new AppError("One or more menu IDs are invalid", 400);
    }

    // Replace all assignments for this role (full replace strategy)
    await prisma.$transaction([
      prisma.roleMenuPermission.deleteMany({ where: { roleId } }),
      prisma.roleMenuPermission.createMany({
        data: data.menuIds.map((menuId) => ({ roleId, menuId })),
        skipDuplicates: true,
      }),
    ]);

    return this.getMenusForRole(roleId);
  }

  async addMenusToRole(roleId: number, menuIds: number[]) {
    const role = await prisma.rbacRole.findUnique({ where: { id: roleId } });
    if (!role) throw new AppError("Role not found", 404);

    await prisma.roleMenuPermission.createMany({
      data: menuIds.map((menuId) => ({ roleId, menuId })),
      skipDuplicates: true,
    });

    return this.getMenusForRole(roleId);
  }

  async removeMenusFromRole(roleId: number, menuIds: number[]) {
    await prisma.roleMenuPermission.deleteMany({
      where: { roleId, menuId: { in: menuIds } },
    });
  }

  async getMenusForRole(roleId: number): Promise<MenuTreeNode[]> {
    const roleMenus = await prisma.roleMenuPermission.findMany({
      where: { roleId },
      include: { menu: true },
    });

    const assignedMenus: Menu[] = roleMenus
      .map((rm) => rm.menu)
      .filter((m) => m.isActive);

    const allMenus = await prisma.menu.findMany({
      where: { isActive: true },
      orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }],
    });

    const allowedMenuIds = new Set<number>(
      assignedMenus.map((menu) => menu.id),
    );
    const resolvedMenus = this.resolveMenuSelection(allMenus, allowedMenuIds);

    return buildTree(resolvedMenus);
  }

  // ── For authenticated user ─────────────────────────────────

  /**
   * Given a userId, resolve their role(s) and return the merged menu tree.
   * If a user has multiple roles, menus are union-merged.
   */
  async getMenusForUser(userId: number): Promise<MenuTreeNode[]> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                roleMenuPermissions: {
                  include: { menu: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) throw new AppError("User not found", 404);

    // Explicit permissions only — OR-merged across all of the user's roles.
    // Do NOT infer child permissions from a permitted parent.
    const allowedMenuIds = new Set<number>();
    for (const ur of user.userRoles) {
      for (const rm of ur.role.roleMenuPermissions) {
        if (rm.menu.isActive) {
          allowedMenuIds.add(rm.menu.id);
        }
      }
    }

    if (allowedMenuIds.size === 0) return [];

    const allMenus = await prisma.menu.findMany({
      where: { isActive: true },
      orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }],
    });

    const menuById = new Map(allMenus.map((m) => [m.id, m]));

    // For each explicitly permitted menu, pull in its ancestor chain only
    // (so GROUP/HEADER containers render), never its descendants.
    const visibleMenuIds = new Set<number>();
    for (const id of allowedMenuIds) {
      let current = menuById.get(id);
      while (current) {
        visibleMenuIds.add(current.id);
        if (current.parentId == null) break;
        current = menuById.get(current.parentId);
      }
    }

    const resolvedMenus = allMenus.filter((m) => visibleMenuIds.has(m.id));

    return buildTree(resolvedMenus);
  }
  // ── Private ────────────────────────────────────────────────

  private async syncRoleMenuPermissions(menuId: number, roleIds: number[]) {
    const normalizedRoleIds = [
      ...new Set(roleIds.filter((id) => Number.isInteger(id) && id > 0)),
    ];

    if (normalizedRoleIds.length > 0) {
      const roles = await prisma.rbacRole.findMany({
        where: { id: { in: normalizedRoleIds } },
        select: { id: true },
      });
      const foundRoleIds = new Set(roles.map((role) => role.id));
      const missingRoleIds = normalizedRoleIds.filter(
        (id) => !foundRoleIds.has(id),
      );

      if (missingRoleIds.length > 0) {
        throw new AppError("One or more role IDs are invalid", 400);
      }
    }

    const currentAssignments = await prisma.roleMenuPermission.findMany({
      where: { menuId },
      select: { roleId: true },
    });
    const currentRoleIds = new Set(
      currentAssignments.map((item) => item.roleId),
    );
    const targetRoleIds = new Set(normalizedRoleIds);

    const toRemove = [...currentRoleIds].filter(
      (roleId) => !targetRoleIds.has(roleId),
    );
    const toAdd = normalizedRoleIds.filter(
      (roleId) => !currentRoleIds.has(roleId),
    );

    if (toRemove.length > 0) {
      await prisma.roleMenuPermission.deleteMany({
        where: { menuId, roleId: { in: toRemove } },
      });
    }

    if (toAdd.length > 0) {
      await prisma.roleMenuPermission.createMany({
        data: toAdd.map((roleId) => ({ menuId, roleId })),
      });
    }
  }

  private resolveMenuSelection(
    allMenus: Menu[],
    allowedMenuIds: Set<number>,
  ): Menu[] {
    const selectedIds = new Set<number>();
    const parentMap = new Map<number, number | null>();
    const childrenByParent = new Map<number, Menu[]>();

    for (const menu of allMenus) {
      parentMap.set(menu.id, menu.parentId);

      const parentKey = menu.parentId ?? -1;
      if (!childrenByParent.has(parentKey)) {
        childrenByParent.set(parentKey, []);
      }
      childrenByParent.get(parentKey)!.push(menu);
    }

    const visitAncestors = (menuId: number) => {
      if (selectedIds.has(menuId)) return;

      selectedIds.add(menuId);
      const parentId = parentMap.get(menuId);
      if (parentId !== null && parentId !== undefined) {
        visitAncestors(parentId);
      }
    };

    for (const menuId of allowedMenuIds) {
      visitAncestors(menuId);
    }

    const stack = [...allowedMenuIds];
    while (stack.length > 0) {
      const menuId = stack.pop()!;
      const children = childrenByParent.get(menuId) ?? [];

      for (const child of children) {
        if (!selectedIds.has(child.id)) {
          selectedIds.add(child.id);
          stack.push(child.id);
        }
      }
    }

    return allMenus.filter((menu) => selectedIds.has(menu.id));
  }

  private async findMenuOrThrow(id: number) {
    const menu = await prisma.menu.findUnique({ where: { id } });
    if (!menu) throw new AppError("Menu not found", 404);
    return menu;
  }
}

export const menuService = new MenuService();
