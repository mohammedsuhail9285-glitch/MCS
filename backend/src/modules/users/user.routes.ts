import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { profileUpdateSchema } from "../../validators/address.validators";
import * as controller from "./user.controller";

const router = Router();
router.use(authenticate);
router.get("/profile", controller.getProfile);
router.patch("/profile", validate({ body: profileUpdateSchema }), controller.updateProfile);

export default router;
