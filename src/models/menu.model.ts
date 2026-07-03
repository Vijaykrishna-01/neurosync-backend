// src/models/menu.model.ts
import { z } from "zod";

// ─── Zod Schemas ─────────────────────────────────────────────

export const CreateMenuSchema = z.object({
  name: z.string().min(1, "Menu name is required").max(100),
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  path: z.string().max(255).optional().nullable(),
  icon: z.string().max(100).optional().nullable(),
  target: z.enum(["SELF", "BLANK"]).default("SELF"),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
  parentId: z.number().int().positive().optional().nullable(),
});

export const UpdateMenuSchema = CreateMenuSchema.partial();

export const AssignMenusToRoleSchema = z.object({
  menuIds: z
    .array(z.number().int().positive())
    .min(1, "At least one menu ID is required"),
});

export const ReorderMenuSchema = z.object({
  items: z.array(
    z.object({
      id: z.number().int().positive(),
      sortOrder: z.number().int().min(0),
    })
  ),
});

// ─── Types ───────────────────────────────────────────────────

export type CreateMenuInput = z.infer<typeof CreateMenuSchema>;
export type UpdateMenuInput = z.infer<typeof UpdateMenuSchema>;
export type AssignMenusToRoleInput = z.infer<typeof AssignMenusToRoleSchema>;
export type ReorderMenuInput = z.infer<typeof ReorderMenuSchema>;

// ─── Response Shape (nested tree) ────────────────────────────

export interface MenuTreeNode {
  id: number;
  name: string;
  slug: string;
  path: string | null;
  icon: string | null;
  target: "SELF" | "BLANK";
  sortOrder: number;
  children: MenuTreeNode[];
}