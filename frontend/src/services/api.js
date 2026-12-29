import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api` : '/api';
const ASSET_BASE = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/$/, '') : '';

export const resolveAssetUrl = (path, { width, quality = 'auto', format = 'auto' } = {}) => {
  if (!path) return '';
  let resolved = path;
  if (!path.startsWith('http://') && !path.startsWith('https://') && !path.startsWith('data:')) {
    resolved = `${ASSET_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  }

  // Automatically serve WebP/AVIF & resized images from Cloudinary
  if (resolved.includes('res.cloudinary.com') && resolved.includes('/image/upload/')) {
    const [prefix, rest] = resolved.split('/image/upload/');
    if (rest && !rest.startsWith('f_') && !rest.startsWith('w_') && !rest.startsWith('q_')) {
      const transforms = [`f_${format}`, `q_${quality}`];
      if (width) transforms.push(`w_${width}`, 'c_limit');
      return `${prefix}/image/upload/${transforms.join(',')}/${rest}`;
    }
  }

  return resolved;
};

export const buildResponsiveImage = (path, widths = [320, 480, 720, 960]) => {
  const src = resolveAssetUrl(path, { width: widths[widths.length - 1] });
  if (!path || !String(path).includes('res.cloudinary.com') || !String(path).includes('/image/upload/')) {
    return { src, srcSet: undefined };
  }
  const srcSet = widths
    .map((w) => `${resolveAssetUrl(path, { width: w })} ${w}w`)
    .join(', ');
  return { src, srcSet };
};

export const getDownloadFileUrl = (token, slug = 'colournest-ebook') => {
  const safeSlug = String(slug || 'colournest-ebook')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${API_BASE}/downloads/pdf/${encodeURIComponent(safeSlug || 'colournest-ebook')}.pdf?token=${encodeURIComponent(token)}`;
};

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('colournest_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
