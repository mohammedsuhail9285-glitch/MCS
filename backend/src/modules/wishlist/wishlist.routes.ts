import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { wishlistAddSchema, wishlistMoveSchema } from "../../validators/wishlist.validators";
import * as controller from "./wishlist.controller";

const router = Router();
router.use(authenticate);
router.get("/", controller.get);
router.get("/count", controller.countHandler);
router.post("/items", validate({ body: wishlistAddSchema }), controller.add);
router.delete("/items/:productId", controller.remove);
router.post("/items/:productId/move-to-cart", validate({ body: wishlistMoveSchema }), controller.move);

export default router;
