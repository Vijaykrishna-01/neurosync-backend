import type { NextFunction, Request, Response } from "express";
import type { UpdateUserInput, UserInput } from "../models/user.model.js";
export declare const createUserController: (req: Request<unknown, unknown, UserInput>, res: Response, next: NextFunction) => Promise<void>;
export declare const getUsersController: (_req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getUserController: (req: Request<{
    id: string;
}>, res: Response, next: NextFunction) => Promise<void>;
export declare const updateUserController: (req: Request<{
    id: string;
}, unknown, UpdateUserInput>, res: Response, next: NextFunction) => Promise<void>;
export declare const deleteUserController: (req: Request<{
    id: string;
}>, res: Response, next: NextFunction) => Promise<void>;
export declare const approveUserController: (req: Request<{
    id: string;
}>, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=user.controller.d.ts.map