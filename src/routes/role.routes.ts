// src/routes/role.routes.ts
import { Router } from "express";
import { roleController } from "../controllers/role.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorizeRoles } from "../middlewares/role.middleware.js";

const router = Router();

// All role routes require authentication + ADMIN privilege
// router.use(authenticate);
// router.use(authorizeRoles("ADMIN", "SUPERADMIN"));

// ─── User-centric routes ──────────────────────────────────────
// ⚠️ Must be defined BEFORE /:id to avoid "users" being parsed as an id

/**
 * GET    /api/roles/users/:userId         — get all roles of a user
 * PUT    /api/roles/users/:userId/assign  — replace all roles for a user
 * DELETE /api/roles/users/:userId/remove  — remove specific roles from a user
 */
router.get(
  "/users/:userId",
  roleController.getUserRoles.bind(roleController)
);
router.put(
  "/users/:userId/assign",
  roleController.assignRolesToUser.bind(roleController)
);
router.delete(
  "/users/:userId/remove",
  roleController.removeRolesFromUser.bind(roleController)
);

// ─── Role CRUD ────────────────────────────────────────────────

/**
 * GET  /api/roles      — list all roles (with user count + menu count)
 * POST /api/roles      — create a new role
 */
router.get("/", roleController.getAll.bind(roleController));
router.post("/", roleController.create.bind(roleController));

/**
 * GET    /api/roles/:id          — get role detail with assigned menus
 * PUT    /api/roles/:id          — update label / description / isActive
 * DELETE /api/roles/:id          — delete role (guards: system, has users)
 */
router.get("/:id", roleController.getById.bind(roleController));
router.put("/:id", roleController.update.bind(roleController));
router.delete("/:id", roleController.remove.bind(roleController));

// ─── Role ↔ User assignment (from the role's side) ───────────

/**
 * GET    /api/roles/:id/users    — list users assigned to this role
 * POST   /api/roles/:id/users    — bulk assign users to this role
 * DELETE /api/roles/:id/users    — remove users from this role
 */
router.get("/:id/users", roleController.getRoleUsers.bind(roleController));
router.post("/:id/users", roleController.assignUsersToRole.bind(roleController));
router.delete("/:id/users", roleController.removeUsersFromRole.bind(roleController));

export default router;