const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export type AllowedImageMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export interface ValidatedImageResult {
  file: File;
  mimeType: AllowedImageMimeType;
  originalFilename: string;
  fileSize: number;
  previewUrl: string;
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type as AllowedImageMimeType)) {
    return 'Only JPEG, PNG, and WebP images are supported.';
  }
  if (file.size <= 0) {
    return 'Selected image file is empty.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Image exceeds the 10 MB maximum file size.';
  }
  return null;
}

/**
 * Compresses large images client-side while preserving aspect ratio.
 * Keeps files <= 1.6 MB where possible for fast campus mobile uploads.
 */
export async function compressImageIfNeeded(
  file: File,
  maxWidth = 1600,
  quality = 0.82,
): Promise<File> {
  if (file.size <= 600 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const outputMime: AllowedImageMimeType =
        file.type === 'image/png' ? 'image/png' : 'image/jpeg';

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const compressed = new File([blob], file.name, {
            type: outputMime,
            lastModified: Date.now(),
          });
          resolve(compressed);
        },
        outputMime,
        quality,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}
