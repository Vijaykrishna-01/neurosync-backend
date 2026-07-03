import { z } from "zod";
import { normalizeEmail } from "../utils/rbac.js";
export const registerSchema = z.object({
    name: z.string().min(2),
    email: z.email().transform(normalizeEmail),
    password: z.string().min(6),
});
export const loginSchema = z.object({
    email: z.email().transform(normalizeEmail),
    password: z.string()
});
//# sourceMappingURL=auth.model.js.map