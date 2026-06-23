import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";
import { approveUserController, createUserController, deleteUserController, getUserController, getUsersController, updateUserController, } from "../controllers/user.controller.js";
import { managerRoles } from "../utils/rbac.js";
const router = Router();
router.use(authMiddleware);
router.post("/", allowRoles(...managerRoles), createUserController);
router.get("/", allowRoles(...managerRoles), getUsersController);
router.patch("/:id/approve", allowRoles(...managerRoles), approveUserController);
router.get("/:id", getUserController);
router.put("/:id", updateUserController);
router.delete("/:id", allowRoles(...managerRoles), deleteUserController);
export default router;
//# sourceMappingURL=user.routes.js.map