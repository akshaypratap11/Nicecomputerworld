"use client";

import { ALLOWED_IMAGE_MIME_TYPES } from "./laptop-validation";

export const MAX_IMAGE_DIMENSION = 1600;
const WEBP_QUALITY = 0.84;

export function isSupportedImageFile(file: File): boolean {
  return (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type);
}

/**
 * Resizes a JPG, PNG, or WebP file in the browser so its longest side is at
 * most 1600px, then encodes it as WebP.
 */
export async function resizeImageToWebP(file: File): Promise<Blob> {
  if (!isSupportedImageFile(file)) {
    throw new Error("Only JPG, PNG, and WebP images are supported.");
  }

  const bitmap = await loadImageBitmap(file);
  const { width, height } = bitmap;

  const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(width, height));
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Your browser could not process this image.");
  }

  ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((result) => resolve(result), "image/webp", WEBP_QUALITY)
  );

  if (!blob) {
    throw new Error("Failed to convert image to WebP.");
  }

  return blob;
}

async function loadImageBitmap(
  file: File
): Promise<{ width: number; height: number; close: () => void } & CanvasImageSource> {
  if (typeof createImageBitmap === "function") {
    const bmp = await createImageBitmap(file);
    return bmp as unknown as {
      width: number;
      height: number;
      close: () => void;
    } & CanvasImageSource;
  }

  // Fallback for older Android WebViews
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image file."));
      el.src = objectUrl;
    });
    return Object.assign(img, {
      close: () => URL.revokeObjectURL(objectUrl),
    }) as unknown as {
      width: number;
      height: number;
      close: () => void;
    } & CanvasImageSource;
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}
