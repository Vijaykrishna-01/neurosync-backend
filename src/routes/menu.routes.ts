// src/routes/menu.routes.ts
import { Router } from "express";
import { menuController } from "../controllers/menu.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorizeRoles } from "../middlewares/role.middleware.js";

const router = Router();

// ─────────────────────────────────────────────────────────────
// All routes require authentication
// ─────────────────────────────────────────────────────────────
router.use(authenticate);

// ─── User Route (any authenticated user) ──────────────────────
/**
 * GET /api/menus/my-menus
 * Returns the dynamic menu tree for the logged-in user's role(s)
 * ⚠️  Must be defined BEFORE /:id to avoid "my-menus" being parsed as an id
 */
router.get("/my-menus", menuController.getMyMenus.bind(menuController));

// ─── Admin: Role–Menu Assignment ──────────────────────────────
// PUT    /api/menus/roles/:roleId/assign  — full replace
// POST   /api/menus/roles/:roleId/add     — append
// DELETE /api/menus/roles/:roleId/remove  — remove specific
// GET    /api/menus/roles/:roleId         — preview tree for a role
router.get(
  "/roles/:roleId",
  authorizeRoles("ADMIN", "SUPERADMIN"),
  menuController.getByRole.bind(menuController)
);
router.put(
  "/roles/:roleId/assign",
  authorizeRoles("ADMIN", "SUPERADMIN"),
  menuController.assignToRole.bind(menuController)
);
router.post(
  "/roles/:roleId/add",
  authorizeRoles("ADMIN", "SUPERADMIN"),
  menuController.addToRole.bind(menuController)
);
router.delete(
  "/roles/:roleId/remove",
  authorizeRoles("ADMIN", "SUPERADMIN"),
  menuController.removeFromRole.bind(menuController)
);

// ─── Admin: Menu CRUD ─────────────────────────────────────────
// PATCH  /api/menus/reorder  — must come before /:id
router.patch(
  "/reorder",
  authorizeRoles("ADMIN", "SUPERADMIN"),
  menuController.reorder.bind(menuController)
);

// GET    /api/menus       — flat list for admin panel
// POST   /api/menus       — create
// GET    /api/menus/:id
// PUT    /api/menus/:id
// DELETE /api/menus/:id
router.get(
  "/",
  authorizeRoles("ADMIN", "SUPERADMIN"),
  menuController.getAll.bind(menuController)
);
router.post(
  "/",
  authorizeRoles("ADMIN", "SUPERADMIN"),
  menuController.create.bind(menuController)
);
router.get(
  "/:id",
  authorizeRoles("ADMIN", "SUPERADMIN"),
  menuController.getById.bind(menuController)
);
router.put(
  "/:id",
  authorizeRoles("ADMIN", "SUPERADMIN"),
  menuController.update.bind(menuController)
);
router.delete(
  "/:id",
  authorizeRoles("ADMIN", "SUPERADMIN"),
  menuController.remove.bind(menuController)
);

export default router;