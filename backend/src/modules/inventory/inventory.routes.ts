import { Router } from "express";
import { authenticate, requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { stockAdjustSchema } from "../../validators/product.validators";
import * as controller from "./inventory.controller";

const router = Router();
router.use(authenticate, requireAdmin);
router.get("/", controller.list);
router.get("/movements", controller.movements);
router.patch("/:variantId/stock", validate({ body: stockAdjustSchema }), controller.adjust);

export default router;
