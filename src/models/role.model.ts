// src/models/role.model.ts
import { z } from "zod";

// ─── Zod Schemas ─────────────────────────────────────────────

export const CreateRoleSchema = z.object({
  name: z
    .string()
    .min(1, "Role name is required")
    .max(50)
    .regex(
      /^[A-Z0-9_]+$/,
      "Role name must be uppercase letters, numbers, or underscores (e.g. ADMIN, SUPER_USER)",
    ),
  label: z.string().min(1, "Label is required").max(100),
  description: z.string().max(255).optional().nullable(),
  isActive: z.boolean().default(true),
});

export const UpdateRoleSchema = z.object({
  label: z.string().min(1).max(100).optional(),
  description: z.string().max(255).optional().nullable(),
  isActive: z.boolean().optional(),
});
// Note: `name` and `isSystem` are intentionally excluded from updates

export const AssignRolesToUserSchema = z.object({
  roleIds: z
    .array(z.number().int().positive())
    .min(1, "At least one role ID is required"),
});

export const AssignUsersToRoleSchema = z.object({
  userIds: z
    .array(z.number().int().positive())
    .min(1, "At least one user ID is required"),
});

// ─── Types ───────────────────────────────────────────────────

export type CreateRoleInput = z.infer<typeof CreateRoleSchema>;
export type UpdateRoleInput = z.infer<typeof UpdateRoleSchema>;
export type AssignRolesToUserInput = z.infer<typeof AssignRolesToUserSchema>;
export type AssignUsersToRoleInput = z.infer<typeof AssignUsersToRoleSchema>;