import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Generate random ID
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Format date to YYYY-MM-DD
export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// Image compression
const PHOTO_MAX_PX = 1280;
const PHOTO_QUALITY = 0.72;

export function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let { width, height } = img;
        if (width > PHOTO_MAX_PX || height > PHOTO_MAX_PX) {
          if (width >= height) {
            height = Math.round((height * PHOTO_MAX_PX) / width);
            width = PHOTO_MAX_PX;
          } else {
            width = Math.round((width * PHOTO_MAX_PX) / height);
            height = PHOTO_MAX_PX;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject('No canvas context');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', PHOTO_QUALITY));
      };
      if (e.target?.result) {
        img.src = e.target.result as string;
      } else {
        reject('No result');
      }
    };
    reader.readAsDataURL(file);
  });
}
