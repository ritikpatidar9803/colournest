import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { PUBLIC_UPLOAD_DIR } from '../config/storage.js';

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'pdfFile') {
    if (file.mimetype === 'application/pdf') {
      return cb(null, true);
    }
    return cb(new Error('Only PDF files are allowed for e-book uploads'), false);
  }
  if (['coverImage', 'previewImages'].includes(file.fieldname)) {
    if (file.mimetype.startsWith('image/')) {
      return cb(null, true);
    }
    return cb(new Error('Only image files are allowed for covers and previews'), false);
  }
  cb(null, true);
};

export const uploadProductAssets = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB max per file
  },
}).fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'previewImages', maxCount: 6 },
  { name: 'pdfFile', maxCount: 1 },
]);

export const savePublicImage = (file, folder = 'covers') => {
  const ext = path.extname(file.originalname) || '.png';
  const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const targetDir = path.join(PUBLIC_UPLOAD_DIR, folder);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  fs.writeFileSync(path.join(targetDir, safeName), file.buffer);
  return `/uploads/${folder}/${safeName}`;
};
