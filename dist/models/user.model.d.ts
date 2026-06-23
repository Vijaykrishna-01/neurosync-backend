import { z } from "zod";
export declare const roleSchema: z.ZodEnum<{
    SUPERADMIN: "SUPERADMIN";
    ADMIN: "ADMIN";
    TEACHER: "TEACHER";
    STUDENT: "STUDENT";
    REVIEWER: "REVIEWER";
}>;
export declare const statusSchema: z.ZodEnum<{
    PENDING: "PENDING";
    ACTIVE: "ACTIVE";
    SUSPENDED: "SUSPENDED";
}>;
export declare const createUserSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodEmail;
    password: z.ZodString;
    role: z.ZodOptional<z.ZodEnum<{
        SUPERADMIN: "SUPERADMIN";
        ADMIN: "ADMIN";
        TEACHER: "TEACHER";
        STUDENT: "STUDENT";
        REVIEWER: "REVIEWER";
    }>>;
}, z.core.$strip>;
export declare const updateUserSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    email: z.ZodOptional<z.ZodEmail>;
    password: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<z.ZodOptional<z.ZodEnum<{
        SUPERADMIN: "SUPERADMIN";
        ADMIN: "ADMIN";
        TEACHER: "TEACHER";
        STUDENT: "STUDENT";
        REVIEWER: "REVIEWER";
    }>>>;
    status: z.ZodOptional<z.ZodEnum<{
        PENDING: "PENDING";
        ACTIVE: "ACTIVE";
        SUSPENDED: "SUSPENDED";
    }>>;
}, z.core.$strip>;
export type UserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
//# sourceMappingURL=user.model.d.ts.map