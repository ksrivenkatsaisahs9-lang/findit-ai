import { CONFIG } from '../shared/constants.js';

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export function validateImageFile(file) {
  if (!file) return { valid: false, error: 'No file selected.' };
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return { valid: false, error: 'Unsupported file type. Use PNG, JPG, WEBP, or GIF.' };
  }
  if (file.size > CONFIG.MAX_IMAGE_BYTES * 3) {
    return { valid: false, error: 'Image is too large (max 6MB before compression).' };
  }
  return { valid: true, error: null };
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses and resizes an uploaded image on a canvas (max 800px) to keep
 * payloads and localStorage/API transfers fast and small.
 */
export async function compressImageFile(file, { maxDim = 800, quality = 0.78 } = {}) {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }
  const rawUrl = await fileToDataUrl(file);
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return rawUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || maxDim) * scale));
        const h = Math.max(1, Math.round((img.height || maxDim) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(rawUrl);
      }
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export function extractColorSignature(dataUrl) {
  return new Promise((resolve) => {
    if (!dataUrl || typeof window === 'undefined') {
      resolve([128, 128, 128]);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 24, 24);
        const { data } = ctx.getImageData(0, 0, 24, 24);
        let r = 0, g = 0, b = 0, count = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] > 30) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count++;
          }
        }
        if (count === 0) return resolve([128, 128, 128]);
        resolve([Math.round(r / count), Math.round(g / count), Math.round(b / count)]);
      } catch {
        resolve([128, 128, 128]);
      }
    };
    img.onerror = () => resolve([128, 128, 128]);
    img.src = dataUrl;
  });
}

export function compareColorSignatures(sigA, sigB) {
  if (!Array.isArray(sigA) || !Array.isArray(sigB) || sigA.length < 3 || sigB.length < 3) {
    return 0.45;
  }
  const dr = sigA[0] - sigB[0];
  const dg = sigA[1] - sigB[1];
  const db = sigA[2] - sigB[2];
  const dist = Math.sqrt(dr * dr + dg * dg + db * db);
  const maxDist = Math.sqrt(255 * 255 * 3);
  return Math.max(0, Math.min(1, 1 - dist / maxDist));
}

export function createItemSvgDataUrl({ label, accent = '#38bdf8', bg = '#0f172a', icon = 'box' }) {
  const iconPaths = {
    laptop: '<rect x="36" y="42" width="88" height="56" rx="6" fill="none" stroke="ACCENT" stroke-width="4"/><path d="M24 106h112l-8 10H32l-8-10z" fill="ACCENT" opacity="0.85"/>',
    phone: '<rect x="56" y="28" width="48" height="104" rx="10" fill="none" stroke="ACCENT" stroke-width="4"/><circle cx="80" cy="118" r="4" fill="ACCENT"/>',
    wallet: '<rect x="34" y="46" width="92" height="68" rx="10" fill="none" stroke="ACCENT" stroke-width="4"/><circle cx="106" cy="80" r="4" fill="ACCENT"/>',
    keys: '<circle cx="58" cy="70" r="18" fill="none" stroke="ACCENT" stroke-width="4"/><path d="M74 70h52M106 70v16M120 70v12" stroke="ACCENT" stroke-width="4" stroke-linecap="round"/>',
    headphones: '<path d="M40 88v-8a40 40 0 0 1 80 0v8" fill="none" stroke="ACCENT" stroke-width="4"/><rect x="32" y="84" width="16" height="32" rx="8" fill="ACCENT" opacity="0.85"/><rect x="112" y="84" width="16" height="32" rx="8" fill="ACCENT" opacity="0.85"/>',
    backpack: '<rect x="46" y="42" width="68" height="82" rx="16" fill="none" stroke="ACCENT" stroke-width="4"/><path d="M64 42V32a16 16 0 0 1 32 0v10" fill="none" stroke="ACCENT" stroke-width="4"/>',
    box: '<rect x="40" y="44" width="80" height="72" rx="10" fill="none" stroke="ACCENT" stroke-width="4"/><path d="M40 66h80" stroke="ACCENT" stroke-width="3"/>',
  };
  const shape = (iconPaths[icon] || iconPaths.box).replace(/ACCENT/g, accent);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 160 160">
    <rect width="160" height="160" fill="${bg}"/>
    ${shape}
    <text x="80" y="148" text-anchor="middle" fill="#cbd5e1" font-family="Inter,sans-serif" font-size="9" font-weight="600">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
