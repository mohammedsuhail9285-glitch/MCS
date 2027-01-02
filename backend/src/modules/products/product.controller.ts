import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { created, success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import * as service from "./product.service";
import { prisma } from "../../config/prisma";
import { assertImage, uploadImage } from "../../integrations/cloudinary/upload.service";

export const list = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await service.listProducts(
    req.query as Record<string, unknown>,
    req.query.sort as string | undefined,
  );
  return success(res, items, "Bicycles fetched successfully", 200, meta);
});

export const facets = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.facets(
    typeof req.query.category === "string" ? req.query.category : undefined,
  );
  return success(res, data, "Filter options fetched");
});

export const suggestions = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.suggestions(String(req.query.q));
  return success(res, data, "Suggestions fetched");
});

export const detail = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.getProductBySlug(req.params.slug);
  return success(res, data, "Bicycle fetched successfully");
});

export const stockAlert = asyncHandler(async (req: Request, res: Response) => {
  const contact = String(req.body.contact).trim();
  const isEmail = contact.includes("@");
  await prisma.contactMessage.create({
    data: {
      name: "Back-in-Stock Subscriber",
      email: isEmail ? contact.toLowerCase() : "stock-alert@maharajacycles.local",
      phone: isEmail ? null : contact,
      subject: `[Back-in-Stock Alert] ${req.body.productName} (${req.body.variantLabel})`,
      message: `Notify ${contact} when ${req.body.productName} (${req.body.variantLabel}, slug: ${req.body.productSlug}) is back in stock.`,
    },
  });
  return created(res, { subscribed: true }, "We'll notify you as soon as this variant is back in stock.");
});

export const adminList = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await service.listAdminProducts(req.query as Record<string, unknown>);
  return success(res, items, "Products fetched", 200, meta);
});

export const adminDetail = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.getAdminProduct(req.params.id);
  return success(res, data, "Product fetched");
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.createProduct(req.body);
  return created(res, data, "Bicycle created successfully");
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.updateProduct(req.params.id, req.body);
  return success(res, data, "Bicycle updated successfully");
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.deleteProduct(req.params.id);
  return success(
    res,
    result,
    result.archived
      ? "Bicycle has order history and was archived (deactivated) instead of deleted"
      : "Bicycle deleted",
  );
});

export const uploadImages = asyncHandler(async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[]) ?? [];
  if (!files.length) throw ApiError.badRequest("Select at least one image");
  files.forEach(assertImage);
  const urls = await Promise.all(files.map((file) => uploadImage(file.buffer, file.originalname)));
  return created(res, { urls }, "Images uploaded");
});
