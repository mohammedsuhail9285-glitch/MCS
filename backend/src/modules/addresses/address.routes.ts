import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { addressCreateSchema, addressUpdateSchema } from "../../validators/address.validators";
import * as controller from "./address.controller";

const router = Router();
router.use(authenticate);
router.get("/", controller.list);
router.post("/", validate({ body: addressCreateSchema }), controller.create);
router.patch("/:id", validate({ body: addressUpdateSchema }), controller.update);
router.delete("/:id", controller.remove);
router.post("/:id/default", controller.setDefault);

export default router;
