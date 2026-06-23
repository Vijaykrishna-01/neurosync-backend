import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
export const errorHandler = (err, _req, res, _next) => {
    console.error(err);
    if (err instanceof ZodError) {
        res.status(400).json({
            message: "Validation failed",
            errors: err.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            })),
        });
        return;
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2002") {
            res.status(409).json({
                message: "A user with this email already exists",
            });
            return;
        }
        if (err.code === "P2025") {
            res.status(404).json({
                message: "User not found",
            });
            return;
        }
    }
    if (err instanceof Error && "status" in err) {
        res.status(err.status ?? 500).json({
            message: err.message,
        });
        return;
    }
    res.status(500).json({
        message: "Something went wrong",
    });
};
//# sourceMappingURL=error.middleware.js.map