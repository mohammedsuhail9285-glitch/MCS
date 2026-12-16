import { Router } from "express";
import { validate } from "../../middleware/validate";
import { authenticate, requireAdmin } from "../../middleware/auth";
import { categoryCreateSchema, categoryUpdateSchema } from "../../validators/category.validators";
import * as controller from "./category.controller";

export const publicRouter = Router();
publicRouter.get("/", controller.list);
publicRouter.get("/:slug", controller.detail);

export const adminRouter = Router();
adminRouter.use(authenticate, requireAdmin);
adminRouter.get("/", controller.adminList);
adminRouter.post("/", validate({ body: categoryCreateSchema }), controller.create);
adminRouter.patch("/:id", validate({ body: categoryUpdateSchema }), controller.update);
adminRouter.delete("/:id", controller.remove);
