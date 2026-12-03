/** Real byte inspection for uploads. Browser-side checks alone are never enough. */

export const IMAGE_LIMITS = {
  maxBytes: 2 * 1024 * 1024,
  minBytes: 32,
  maxDimension: 4096,
  minDimension: 32,
  allowedMime: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const,
} as const;

export type ImageInspection =
  | { ok: true; mime: string; width: number | null; height: number | null }
  | { ok: false; reason: string };

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((value, index) => bytes[offset + index] === value);
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.slice(start, start + length));
}

function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

function gifSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 10) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
}

function jpegSize(bytes: Uint8Array): { width: number; height: number } | null {
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = bytes[offset + 1] ?? 0;
    const length = ((bytes[offset + 2] ?? 0) << 8) + (bytes[offset + 3] ?? 0);
    const isStartOfFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isStartOfFrame) {
      const height = ((bytes[offset + 5] ?? 0) << 8) + (bytes[offset + 6] ?? 0);
      const width = ((bytes[offset + 7] ?? 0) << 8) + (bytes[offset + 8] ?? 0);
      return { width, height };
    }
    if (length < 2) return null;
    offset += 2 + length;
  }
  return null;
}

function webpSize(bytes: Uint8Array): { width: number; height: number } | null {
  const chunk = ascii(bytes, 12, 4);
  if (chunk === 'VP8X' && bytes.length >= 30) {
    const width = 1 + ((bytes[24] ?? 0) | ((bytes[25] ?? 0) << 8) | ((bytes[26] ?? 0) << 16));
    const height = 1 + ((bytes[27] ?? 0) | ((bytes[28] ?? 0) << 8) | ((bytes[29] ?? 0) << 16));
    return { width, height };
  }
  if (chunk === 'VP8 ' && bytes.length >= 30) {
    const width = ((bytes[26] ?? 0) | ((bytes[27] ?? 0) << 8)) & 0x3fff;
    const height = ((bytes[28] ?? 0) | ((bytes[29] ?? 0) << 8)) & 0x3fff;
    return { width, height };
  }
  if (chunk === 'VP8L' && bytes.length >= 25) {
    const bits = (bytes[21] ?? 0) | ((bytes[22] ?? 0) << 8) | ((bytes[23] ?? 0) << 16) | ((bytes[24] ?? 0) << 24);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

/**
 * Sniff the actual bytes. A declared `image/svg+xml`, HTML or script payload is
 * rejected even when its filename ends in .png.
 */
export function inspectImage(bytes: Uint8Array, declaredMime: string): ImageInspection {
  if (bytes.byteLength > IMAGE_LIMITS.maxBytes) {
    return { ok: false, reason: `File is ${(bytes.byteLength / 1_048_576).toFixed(2)} MB; the limit is 2 MB.` };
  }
  if (bytes.byteLength < IMAGE_LIMITS.minBytes) {
    return { ok: false, reason: 'File is too small to be a real image.' };
  }

  const head = ascii(bytes, 0, Math.min(bytes.length, 512)).toLowerCase();
  if (head.includes('<svg') || head.includes('<!doctype html') || head.includes('<html') || head.includes('<script')) {
    return { ok: false, reason: 'Active content (HTML/SVG/script) is not accepted as an image.' };
  }

  let mime: string | null = null;
  let size: { width: number; height: number } | null = null;

  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    mime = 'image/png';
    size = pngSize(bytes);
  } else if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    mime = 'image/jpeg';
    size = jpegSize(bytes);
  } else if (ascii(bytes, 0, 6) === 'GIF87a' || ascii(bytes, 0, 6) === 'GIF89a') {
    mime = 'image/gif';
    size = gifSize(bytes);
  } else if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    mime = 'image/webp';
    size = webpSize(bytes);
  }

  if (!mime) {
    return { ok: false, reason: 'Unrecognised image bytes. Upload a PNG, JPEG, WebP or GIF.' };
  }
  if (declaredMime && declaredMime !== mime && declaredMime !== 'application/octet-stream') {
    return { ok: false, reason: `Declared type ${declaredMime} does not match the actual bytes (${mime}).` };
  }

  if (size) {
    if (size.width < IMAGE_LIMITS.minDimension || size.height < IMAGE_LIMITS.minDimension) {
      return { ok: false, reason: `Image is ${size.width}×${size.height}px; the minimum is 32×32.` };
    }
    if (size.width > IMAGE_LIMITS.maxDimension || size.height > IMAGE_LIMITS.maxDimension) {
      return { ok: false, reason: `Image is ${size.width}×${size.height}px; the maximum is 4096×4096.` };
    }
  }

  return { ok: true, mime, width: size?.width ?? null, height: size?.height ?? null };
}
