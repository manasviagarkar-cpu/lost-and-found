import { MAX_IMAGE_BASE64_LENGTH, MAX_IMAGE_DIM } from '../types';

export interface ProcessedImage {
  base64: string;
  previewUrl: string;
  sizeKb: number;
  width: number;
  height: number;
}

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp'];

export async function resizeImageToJpegBase64(file: File): Promise<ProcessedImage> {
  if (!file.type.startsWith('image/') && !ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('Could not read this image. Please try a JPG or PNG photo.'));
      el.src = objectUrl;
    });

    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    if (!naturalW || !naturalH) {
      throw new Error('Invalid image dimensions. Please choose another photo.');
    }

    const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(naturalW, naturalH));
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not process image in this browser.');
    }

    // White background so transparent PNGs convert cleanly to JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const qualities = [0.82, 0.72, 0.62, 0.5, 0.4];
    let dataUrl = '';
    let base64 = '';

    for (const q of qualities) {
      dataUrl = canvas.toDataURL('image/jpeg', q);
      const commaIndex = dataUrl.indexOf(',');
      base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
      if (base64.length <= MAX_IMAGE_BASE64_LENGTH) {
        break;
      }
    }

    if (base64.length > MAX_IMAGE_BASE64_LENGTH) {
      throw new Error('Photo is still too large after compression. Please pick a smaller image.');
    }

    const approxBytes = Math.round((base64.length * 3) / 4);
    return {
      base64,
      previewUrl: dataUrl,
      sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
      width: targetW,
      height: targetH,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
