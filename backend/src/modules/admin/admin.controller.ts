import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { success } from "../../utils/apiResponse";
import * as service from "./admin.service";

export const dashboard = asyncHandler(async (_req: Request, res: Response) => {
  return success(res, await service.dashboard(), "Dashboard metrics fetched");
});

export const analytics = asyncHandler(async (_req: Request, res: Response) => {
  return success(res, await service.analytics(), "Analytics fetched");
});

export const customers = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await service.listCustomers({
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 20,
    search: req.query.search as string | undefined,
  });
  return success(res, items, "Customers fetched", 200, meta);
});

export const customerDetail = asyncHandler(async (req: Request, res: Response) => {
  return success(res, await service.customerDetail(req.params.id), "Customer fetched");
});

export const setCustomerActive = asyncHandler(async (req: Request, res: Response) => {
  return success(
    res,
    await service.setCustomerActive(req.params.id, Boolean(req.body.isActive)),
    "Customer updated",
  );
});

export const getSettings = asyncHandler(async (_req: Request, res: Response) => {
  return success(res, await service.getSettings(), "Settings fetched");
});

export const updateSettings = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.updateSettings(req.body);
  return success(res, data, "Settings saved");
});

export const contactMessages = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await service.listContactMessages({
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 20,
    status: req.query.status as string | undefined,
  });
  return success(res, items, "Messages fetched", 200, meta);
});

export const updateContactMessage = asyncHandler(async (req: Request, res: Response) => {
  return success(
    res,
    await service.updateContactMessage(req.params.id, req.body.status),
    "Message updated",
  );
});

export const serviceBookings = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await service.listServiceBookings({
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 20,
    status: req.query.status as string | undefined,
  });
  return success(res, items, "Service bookings fetched", 200, meta);
});

export const updateServiceBooking = asyncHandler(async (req: Request, res: Response) => {
  return success(
    res,
    await service.updateServiceBooking(req.params.id, req.body.status),
    "Service booking updated",
  );
});

export const newsletter = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await service.listNewsletter({
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 50,
  });
  return success(res, items, "Newsletter subscribers fetched", 200, meta);
});

export const auditLogs = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await service.auditLogs({
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 30,
  });
  return success(res, items, "Audit logs fetched", 200, meta);
});
