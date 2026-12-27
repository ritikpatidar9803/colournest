import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v2 as cloudinary } from 'cloudinary';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isServerless = Boolean(process.env.VERCEL);

export const PRIVATE_PDF_DIR = isServerless
  ? '/tmp/colournest/pdfs'
  : path.resolve(__dirname, '../../storage/pdfs');
export const PUBLIC_UPLOAD_DIR = isServerless
  ? '/tmp/colournest/uploads'
  : path.resolve(__dirname, '../../uploads');

// Ensure directories exist (safe in both local and serverless /tmp)
[PRIVATE_PDF_DIR, path.join(PUBLIC_UPLOAD_DIR, 'covers'), path.join(PUBLIC_UPLOAD_DIR, 'previews')].forEach((dir) => {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  } catch {
    // Ignore read-only FS errors in serverless environments when using S3/Cloudinary
  }
});

const getProvider = () => (process.env.STORAGE_PROVIDER || 'local').toLowerCase();

const getS3Client = () => {
  const config = {
    region: process.env.AWS_REGION || 'ap-south-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    },
  };
  if (process.env.AWS_S3_ENDPOINT) {
    config.endpoint = process.env.AWS_S3_ENDPOINT;
    config.forcePathStyle = true;
  }
  return new S3Client(config);
};

const initCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
};

/**
 * Save a private PDF buffer or local file path to the configured private storage.
 * Returns { storageKey, provider, fileName, fileSize }
 */
export const savePrivatePdf = async (bufferOrPath, originalName) => {
  const provider = getProvider();
  const safeName = `${Date.now()}-${originalName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const buffer = Buffer.isBuffer(bufferOrPath) ? bufferOrPath : fs.readFileSync(bufferOrPath);

  if (provider === 's3') {
    const s3 = getS3Client();
    const key = `pdfs/${safeName}`;
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: 'application/pdf',
      })
    );
    return { storageKey: key, provider: 's3', fileName: safeName, fileSize: buffer.length };
  }

  if (provider === 'cloudinary') {
    initCloudinary();
    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'raw',
          folder: 'colournest/private-pdfs',
          public_id: safeName.replace(/\.pdf$/i, ''),
          format: 'pdf',
          type: 'authenticated',
        },
        (err, res) => (err ? reject(err) : resolve(res))
      );
      uploadStream.end(buffer);
    });
    return {
      storageKey: result.public_id,
      provider: 'cloudinary',
      fileName: safeName,
      fileSize: buffer.length,
    };
  }

  // Default: local private directory (not exposed via express.static)
  const destPath = path.join(PRIVATE_PDF_DIR, safeName);
  fs.writeFileSync(destPath, buffer);
  return { storageKey: safeName, provider: 'local', fileName: safeName, fileSize: buffer.length };
};

/**
 * Delete a private PDF from storage.
 */
export const deletePrivatePdf = async (storageKey, provider = getProvider()) => {
  if (!storageKey) return;
  if (provider === 's3') {
    const s3 = getS3Client();
    await s3.send(new DeleteObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: storageKey }));
    return;
  }
  if (provider === 'cloudinary') {
    initCloudinary();
    await cloudinary.uploader.destroy(storageKey, { resource_type: 'raw', type: 'authenticated' });
    return;
  }
  const filePath = path.join(PRIVATE_PDF_DIR, path.basename(storageKey));
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

const getTokenSecret = () => {
  const secret = process.env.DOWNLOAD_TOKEN_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('DOWNLOAD_TOKEN_SECRET or JWT_SECRET must be configured');
  }
  return secret;
};

/**
 * Create a short-lived HMAC-signed download token (valid for 15 minutes by default).
 */
export const createSignedDownloadToken = ({ orderId, productId, userId, email, expiresInSec = 900 }) => {
  const secret = getTokenSecret();
  const payload = {
    orderId: String(orderId),
    productId: String(productId),
    userId: userId ? String(userId) : null,
    email: email ? String(email).toLowerCase() : null,
    exp: Math.floor(Date.now() / 1000) + expiresInSec,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
};

export const verifySignedDownloadToken = (token) => {
  if (!token || !token.includes('.')) return null;
  const secret = getTokenSecret();
  const [encoded, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

/**
 * Create a short-lived signed receipt access token for guest Order Success page (valid 1 hour).
 */
export const createOrderAccessToken = (orderId, expiresInSec = 3600) => {
  const secret = getTokenSecret();
  const payload = {
    orderId: String(orderId),
    scope: 'order_receipt',
    exp: Math.floor(Date.now() / 1000) + expiresInSec,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
};

export const verifyOrderAccessToken = (token, expectedOrderId) => {
  const payload = verifySignedDownloadToken(token);
  if (!payload || payload.scope !== 'order_receipt') return false;
  return String(payload.orderId) === String(expectedOrderId);
};

/**
 * Get temporary signed URL (for S3/Cloudinary) or local file path for streaming.
 */
export const resolvePrivatePdfAccess = async (pdfFile, downloadFileName) => {
  const provider = pdfFile?.provider || getProvider();
  const key = pdfFile?.storageKey;
  if (!key) throw new Error('PDF file reference missing');
  const fileName = downloadFileName || pdfFile.fileName || 'colournest-ebook.pdf';

  if (provider === 's3') {
    const s3 = getS3Client();
    const command = new GetObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${fileName}"`,
    });
    const url = await getSignedUrl(s3, command, { expiresIn: 300 });
    return { type: 'redirect', url };
  }

  if (provider === 'cloudinary') {
    initCloudinary();
    const url = cloudinary.utils.private_download_url(key, 'pdf', {
      resource_type: 'raw',
      type: 'authenticated',
      attachment: true,
      expires_at: Math.floor(Date.now() / 1000) + 300,
    });
    return { type: 'cloudinary', url };
  }

  const filePath = path.join(PRIVATE_PDF_DIR, path.basename(key));
  if (!fs.existsSync(filePath)) {
    throw new Error('PDF file not found on server');
  }
  return { type: 'local', filePath, fileName };
};
