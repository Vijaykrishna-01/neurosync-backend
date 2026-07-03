import type { NextFunction, Request, Response } from "express";
import type { UpdateUserInput, UserInput } from "../models/user.model.js";
import {
  createUserSchema,
  updateUserSchema,
} from "../models/user.model.js";
import {
  approveUser,
  createUser,
  deleteUser,
  getUserById,
  getUsers,
  updateUser,
} from "../services/user.service.js";
import type { RoleName } from "../utils/rbac.js";


// CREATE

export const createUserController = async (
  req: Request<unknown, unknown, UserInput>,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const user = await createUser(req.user, createUserSchema.parse(req.body));
    res.status(201).json(user);
  } catch (error) {
    next(error);
  }
};


// GET ALL

export const getUsersController = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const users = await getUsers();
    res.json(users);
  } catch (error) {
    next(error);
  }
};




// GET ONE

export const getUserController = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const user = await getUserById(req.user, req.params.id);
    res.json(user);
  } catch (error) {
    next(error);
  }
};




// UPDATE

export const updateUserController = async (
  req: Request<{ id: string }, unknown, UpdateUserInput>,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const user = await updateUser(
      req.user,
      req.params.id,
      updateUserSchema.parse(req.body)
    );
    res.json(user);
  } catch (error) {
    next(error);
  }
};




// DELETE

export const deleteUserController = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    await deleteUser(req.user, req.params.id);
    res.json({
      message: "User deleted",
    });
  } catch (error) {
    next(error);
  }
};

export const approveUserController = async (
  req: Request<{ id: string }, {}, { role?: RoleName }>,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await approveUser(
      req.user,
      req.params.id,
      req.body.role
    );

    res.json(user);
  } catch (err) {
    next(err);
  }
};
