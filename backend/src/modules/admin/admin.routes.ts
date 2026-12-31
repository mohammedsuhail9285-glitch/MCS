import { Router } from "express";
import { z } from "zod";
import { authenticate, requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { DEFAULT_STORE_SETTINGS } from "../../config/constants";
import * as controller from "./admin.controller";

const settingsSchema = z
  .object(
    Object.fromEntries(
      Object.keys(DEFAULT_STORE_SETTINGS).map((key) => [key, z.string().trim().max(500).optional()]),
    ) as Record<keyof typeof DEFAULT_STORE_SETTINGS, z.ZodOptional<z.ZodString>>,
  )
  .partial();

const statusSchema = z.object({ status: z.enum(["NEW", "READ", "RESOLVED"]) });
const serviceStatusSchema = z.object({
  status: z.enum(["NEW", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]),
});
const customerActiveSchema = z.object({ isActive: z.boolean() });

const router = Router();
router.use(authenticate, requireAdmin);
router.get("/dashboard", controller.dashboard);
router.get("/analytics", controller.analytics);
router.get("/customers", controller.customers);
router.get("/customers/:id", controller.customerDetail);
router.patch("/customers/:id", validate({ body: customerActiveSchema }), controller.setCustomerActive);
router.get("/settings", controller.getSettings);
router.patch("/settings", validate({ body: settingsSchema }), controller.updateSettings);
router.get("/contact-messages", controller.contactMessages);
router.patch("/contact-messages/:id", validate({ body: statusSchema }), controller.updateContactMessage);
router.get("/service-bookings", controller.serviceBookings);
router.patch("/service-bookings/:id", validate({ body: serviceStatusSchema }), controller.updateServiceBooking);
router.get("/newsletter", controller.newsletter);
router.get("/audit-logs", controller.auditLogs);

export default router;
