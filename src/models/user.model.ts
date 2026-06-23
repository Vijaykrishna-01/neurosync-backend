import { z } from "zod";

export const roleSchema = z.enum([
  "SUPERADMIN",
  "ADMIN",
  "TEACHER",
  "STUDENT",
  "REVIEWER",
]);

export const statusSchema = z.enum([
  "PENDING",
  "ACTIVE",
  "SUSPENDED",
]);

export const createUserSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.email("Valid email is required").trim().toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: roleSchema.optional(),
});

export const updateUserSchema = createUserSchema
  .partial()
  .extend({
    status: statusSchema.optional(),
  })
  .refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field is required to update a user",
  }
);

export type UserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
