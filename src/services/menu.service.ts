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
    // Validate parent exists if provided
    if (data.parentId) {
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

    const existing = await prisma.menu.findUnique({ where: { slug: data.slug } });
    if (existing) throw new AppError("A menu with this slug already exists", 409);

    return prisma.menu.create({ data: data as any });
  }

  async updateMenu(id: number, data: UpdateMenuInput) {
    await this.findMenuOrThrow(id);

    if (data.slug) {
      const conflict = await prisma.menu.findFirst({
        where: { slug: data.slug, NOT: { id } },
      });
      if (conflict) throw new AppError("A menu with this slug already exists", 409);
    }

    if (data.parentId) {
      const parent = await prisma.menu.findUnique({ where: { id: data.parentId } });
      if (!parent) throw new AppError("Parent menu not found", 404);
      if (parent.parentId !== null) {
        throw new AppError(
          "Submenus cannot have their own submenus (max 2 levels)",
          400,
        );
      }
      if (data.parentId === id) throw new AppError("A menu cannot be its own parent", 400);
    }

    return prisma.menu.update({ where: { id }, data: data as any });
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
        roleMenus: { select: { roleId: true } },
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
      prisma.roleMenu.deleteMany({ where: { roleId } }),
      prisma.roleMenu.createMany({
        data: data.menuIds.map((menuId) => ({ roleId, menuId })),
        skipDuplicates: true,
      }),
    ]);

    return this.getMenusForRole(roleId);
  }

  async addMenusToRole(roleId: number, menuIds: number[]) {
    const role = await prisma.rbacRole.findUnique({ where: { id: roleId } });
    if (!role) throw new AppError("Role not found", 404);

    await prisma.roleMenu.createMany({
      data: menuIds.map((menuId) => ({ roleId, menuId })),
      skipDuplicates: true,
    });

    return this.getMenusForRole(roleId);
  }

  async removeMenusFromRole(roleId: number, menuIds: number[]) {
    await prisma.roleMenu.deleteMany({
      where: { roleId, menuId: { in: menuIds } },
    });
  }

  async getMenusForRole(roleId: number): Promise<MenuTreeNode[]> {
    const roleMenus = await prisma.roleMenu.findMany({
      where: { roleId },
      include: { menu: true },
    });

    const assignedMenus: Menu[] = roleMenus
      .map((rm) => rm.menu)
      .filter((m) => m.isActive);

    // Also include parent menus even if not directly assigned
    // so the tree is coherent (children need their parents)
    const parentIds = [
      ...new Set(
        assignedMenus
          .filter((m) => m.parentId !== null)
          .map((m) => m.parentId as number),
      ),
    ];

    const parents: Menu[] =
      parentIds.length > 0
        ? await prisma.menu.findMany({
            where: { id: { in: parentIds }, isActive: true },
          })
        : [];

    // Merge, deduplicate by id
    const allMenus: Menu[] = [
      ...assignedMenus,
      ...parents.filter((p) => !assignedMenus.find((m) => m.id === p.id)),
    ];

    return buildTree(allMenus);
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
                roleMenus: {
                  include: { menu: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) throw new AppError("User not found", 404);

    // Collect all menus across all roles (union), deduplicate by id
    const menuMap = new Map<number, Menu>();
    for (const userRole of user.userRoles) {
      for (const rm of userRole.role.roleMenus) {
        if (rm.menu.isActive && !menuMap.has(rm.menu.id)) {
          menuMap.set(rm.menu.id, rm.menu);
        }
      }
    }

    const flatMenus = [...menuMap.values()];

    // Fetch any missing parent menus for coherent tree
    const parentIds = [
      ...new Set(
        flatMenus
          .filter((m) => m.parentId !== null && !menuMap.has(m.parentId as number))
          .map((m) => m.parentId as number),
      ),
    ];

    if (parentIds.length > 0) {
      const parents: Menu[] = await prisma.menu.findMany({
        where: { id: { in: parentIds }, isActive: true },
      });
      parents.forEach((p) => !menuMap.has(p.id) && menuMap.set(p.id, p));
    }

    return buildTree([...menuMap.values()]);
  }

  // ── Private ────────────────────────────────────────────────

  private async findMenuOrThrow(id: number) {
    const menu = await prisma.menu.findUnique({ where: { id } });
    if (!menu) throw new AppError("Menu not found", 404);
    return menu;
  }
}

export const menuService = new MenuService();