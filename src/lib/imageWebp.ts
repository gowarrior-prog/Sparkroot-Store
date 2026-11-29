export const PRODUCT_BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2IiBmaWxsPSIjZThlOGU0Ii8+PC9zdmc+";

export interface WebpConversionResult {
  blob: Blob;
  dataUrl: string;
  sizeKB: number;
  width: number;
  height: number;
}

/**
 * Converts any image File (PNG/JPEG/WebP/etc.) to a compressed WebP Blob & data URL
 * in the browser so uploads to Supabase Storage (Spark-prod) stay lightweight.
 */
export async function convertFileToWebp(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; quality?: number } = {}
): Promise<WebpConversionResult> {
  const { maxWidth = 1000, maxHeight = 1000, quality = 0.82 } = options;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(new Error(`Could not load image ${file.name}`));
      image.src = objectUrl;
    });

    let { width, height } = img;
    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context is not available");
    }
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("WebP conversion failed"))),
        "image/webp",
        quality
      );
    });

    const dataUrl = canvas.toDataURL("image/webp", quality);
    const sizeKB = Math.max(1, Math.round(blob.size / 1024));

    return { blob, dataUrl, sizeKB, width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
