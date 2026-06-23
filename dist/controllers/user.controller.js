import { createUserSchema, updateUserSchema, } from "../models/user.model.js";
import { approveUser, createUser, deleteUser, getUserById, getUsers, updateUser, } from "../services/user.service.js";
// CREATE
export const createUserController = async (req, res, next) => {
    try {
        if (!req.user) {
            res.status(401).json({ message: "Unauthorized" });
            return;
        }
        const user = await createUser(req.user, createUserSchema.parse(req.body));
        res.status(201).json(user);
    }
    catch (error) {
        next(error);
    }
};
// GET ALL
export const getUsersController = async (_req, res, next) => {
    try {
        const users = await getUsers();
        res.json(users);
    }
    catch (error) {
        next(error);
    }
};
// GET ONE
export const getUserController = async (req, res, next) => {
    try {
        if (!req.user) {
            res.status(401).json({ message: "Unauthorized" });
            return;
        }
        const user = await getUserById(req.user, req.params.id);
        res.json(user);
    }
    catch (error) {
        next(error);
    }
};
// UPDATE
export const updateUserController = async (req, res, next) => {
    try {
        if (!req.user) {
            res.status(401).json({ message: "Unauthorized" });
            return;
        }
        const user = await updateUser(req.user, req.params.id, updateUserSchema.parse(req.body));
        res.json(user);
    }
    catch (error) {
        next(error);
    }
};
// DELETE
export const deleteUserController = async (req, res, next) => {
    try {
        if (!req.user) {
            res.status(401).json({ message: "Unauthorized" });
            return;
        }
        await deleteUser(req.user, req.params.id);
        res.json({
            message: "User deleted",
        });
    }
    catch (error) {
        next(error);
    }
};
export const approveUserController = async (req, res, next) => {
    try {
        if (!req.user) {
            res.status(401).json({ message: "Unauthorized" });
            return;
        }
        const user = await approveUser(req.user, req.params.id);
        res.json(user);
    }
    catch (error) {
        next(error);
    }
};
//# sourceMappingURL=user.controller.js.map