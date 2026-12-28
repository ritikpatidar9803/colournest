import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v2 as cloudinary } from 'cloudinary';
import { PUBLIC_UPLOAD_DIR } from '../config/storage.js';

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'pdfFile' || file.fieldname === 'freeSampleFile') {
    if (file.mimetype === 'application/pdf') {
      return cb(null, true);
    }
    return cb(new Error('Only PDF files are allowed for e-book and free sample uploads'), false);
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
  { name: 'previewImages', maxCount: 2 },
  { name: 'pdfFile', maxCount: 1 },
  { name: 'freeSampleFile', maxCount: 1 },
]);

export const savePublicImage = async (file, folder = 'covers') => {
  const provider = (process.env.STORAGE_PROVIDER || 'local').toLowerCase();

  if (provider === 'cloudinary' || (process.env.VERCEL && process.env.CLOUDINARY_CLOUD_NAME)) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'image',
          folder: `colournest/${folder}`,
        },
        (err, res) => (err ? reject(err) : resolve(res))
      );
      uploadStream.end(file.buffer);
    });
    return result.secure_url;
  }

  const ext = path.extname(file.originalname) || '.png';
  const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const targetDir = path.join(PUBLIC_UPLOAD_DIR, folder);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  fs.writeFileSync(path.join(targetDir, safeName), file.buffer);
  return `/uploads/${folder}/${safeName}`;
};

export const savePublicSamplePdf = async (file) => {
  const provider = (process.env.STORAGE_PROVIDER || 'local').toLowerCase();
  const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

  if (provider === 'cloudinary' || (process.env.VERCEL && process.env.CLOUDINARY_CLOUD_NAME)) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'raw',
          folder: 'colournest/free-samples',
          public_id: safeName.replace(/\.pdf$/i, ''),
          format: 'pdf',
          type: 'upload',
        },
        (err, res) => (err ? reject(err) : resolve(res))
      );
      uploadStream.end(file.buffer);
    });
    return { url: result.secure_url, fileName: safeName, publicId: result.public_id };
  }

  const targetDir = path.join(PUBLIC_UPLOAD_DIR, 'samples');
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  fs.writeFileSync(path.join(targetDir, safeName), file.buffer);
  return { url: `/uploads/samples/${safeName}`, fileName: safeName, publicId: '' };
};
