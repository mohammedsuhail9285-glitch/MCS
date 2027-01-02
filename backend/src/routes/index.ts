import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes";
import { publicRouter as productRoutes, adminRouter as adminProductRoutes } from "../modules/products/product.routes";
import { publicRouter as categoryRoutes, adminRouter as adminCategoryRoutes } from "../modules/categories/category.routes";
import cartRoutes from "../modules/cart/cart.routes";
import wishlistRoutes from "../modules/wishlist/wishlist.routes";
import addressRoutes from "../modules/addresses/address.routes";
import userRoutes from "../modules/users/user.routes";
import { userRouter as orderRoutes, adminRouter as adminOrderRoutes } from "../modules/orders/order.routes";
import { publicRouter as couponRoutes, adminRouter as adminCouponRoutes } from "../modules/coupons/coupon.routes";
import {
  publicRouter as reviewRoutes,
  userRouter as userReviewRoutes,
  adminRouter as adminReviewRoutes,
} from "../modules/reviews/review.routes";
import {
  publicRouter as paymentRoutes,
  userRouter as userPaymentRoutes,
} from "../modules/payments/payment.routes";
import {
  shippingRouter,
  newsletterRouter,
  contactRouter,
  serviceBookingRouter,
  settingsRouter,
} from "../modules/shipping/shipping.routes";
import adminRoutes from "../modules/admin/admin.routes";
import inventoryRoutes from "../modules/inventory/inventory.routes";
import aiRoutes from "../modules/ai/ai.routes";
import giftCardRoutes from "../modules/giftcards/giftcard.routes";

export const apiRouter = Router();

apiRouter.use("/auth", authRoutes);
apiRouter.use("/products", productRoutes);
apiRouter.use("/categories", categoryRoutes);
apiRouter.use("/cart", cartRoutes);
apiRouter.use("/wishlist", wishlistRoutes);
apiRouter.use("/addresses", addressRoutes);
apiRouter.use("/users", userRoutes);
apiRouter.use("/orders", orderRoutes);
apiRouter.use("/coupons", couponRoutes);
apiRouter.use("/reviews", reviewRoutes);
apiRouter.use("/reviews", userReviewRoutes);
apiRouter.use("/payments", paymentRoutes);
apiRouter.use("/payments", userPaymentRoutes);
apiRouter.use("/shipping", shippingRouter);
apiRouter.use("/newsletter", newsletterRouter);
apiRouter.use("/contact", contactRouter);
apiRouter.use("/services", serviceBookingRouter);
apiRouter.use("/store", settingsRouter);
apiRouter.use("/ai", aiRoutes);
apiRouter.use("/gift-cards", giftCardRoutes);

// Admin surface
apiRouter.use("/admin/products", adminProductRoutes);
apiRouter.use("/admin/categories", adminCategoryRoutes);
apiRouter.use("/admin/orders", adminOrderRoutes);
apiRouter.use("/admin/coupons", adminCouponRoutes);
apiRouter.use("/admin/reviews", adminReviewRoutes);
apiRouter.use("/admin/inventory", inventoryRoutes);
apiRouter.use("/admin", adminRoutes);
