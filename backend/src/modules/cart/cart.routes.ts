import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { addToCartSchema, updateCartItemSchema } from "../../validators/cart.validators";
import * as controller from "./cart.controller";

const router = Router();
router.use(authenticate);
router.get("/", controller.get);
router.post("/items", validate({ body: addToCartSchema }), controller.add);
router.patch("/items/:itemId", validate({ body: updateCartItemSchema }), controller.update);
router.delete("/items/:itemId", controller.remove);
router.delete("/", controller.clear);

export default router;
