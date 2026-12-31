import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import { cloudinaryEnabled, env } from "../../config/env";
import { ApiError } from "../../middleware/errorHandler";
import { logger } from "../../logger";

if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const UPLOAD_DIR = path.resolve(__dirname, "../../../uploads");

function uploadToCloudinary(buffer: Buffer, folder = "maharaja/products"): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        transformation: [{ width: 1600, height: 1200, crop: "limit", quality: "auto:good" }],
      },
      (error, result) => {
        if (error || !result) return reject(error ?? new Error("Cloudinary upload failed"));
        resolve(result);
      },
    );
    stream.end(buffer);
  });
}

export async function uploadImage(buffer: Buffer, originalName: string): Promise<string> {
  if (cloudinaryEnabled) {
    const result = await uploadToCloudinary(buffer);
    return result.secure_url;
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const safeExt = [".jpg", ".jpeg", ".png", ".webp"].includes(
    path.extname(originalName).toLowerCase(),
  )
    ? path.extname(originalName).toLowerCase()
    : ".jpg";
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`;
  await fs.writeFile(path.join(UPLOAD_DIR, filename), buffer);
  logger.info({ filename }, "Stored upload on local disk (Cloudinary not configured)");
  return `/uploads/${filename}`;
}

export const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];

export function assertImage(file: Express.Multer.File) {
  if (!ALLOWED_MIME.includes(file.mimetype)) {
    throw ApiError.badRequest("Only JPG, PNG or WEBP images are allowed");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw ApiError.badRequest("Images must be smaller than 5 MB");
  }
}
