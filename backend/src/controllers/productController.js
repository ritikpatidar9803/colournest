import fs from 'fs';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import Product from '../models/Product.js';
import { savePrivatePdf, deletePrivatePdf, PUBLIC_UPLOAD_DIR } from '../config/storage.js';
import { savePublicImage, savePublicSamplePdf } from '../middleware/upload.js';
import { escapeRegex } from '../middleware/sanitize.js';

export const getProducts = async (req, res, next) => {
  try {
    const {
      search,
      ageGroup,
      category,
      minPrice,
      maxPrice,
      sort = 'popular',
      featured,
      bestseller,
      page = 1,
      limit = 24,
    } = req.query;

    const filter = { published: true };

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
        { category: { $regex: safeSearch, $options: 'i' } },
      ];
    }
    if (ageGroup && ageGroup !== 'all') {
      filter.ageGroup = ageGroup;
    }
    if (category && category !== 'all') {
      filter.category = category;
    }
    if (featured === 'true') filter.featured = true;
    if (bestseller === 'true') filter.bestseller = true;

    let products = await Product.find(filter);

    // Filter by effective price (supports discountPrice)
    if (minPrice !== undefined && minPrice !== '') {
      const min = Number(minPrice);
      products = products.filter((p) => p.effectivePrice >= min);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      const max = Number(maxPrice);
      products = products.filter((p) => p.effectivePrice <= max);
    }

    // Sorting
    if (sort === 'price_asc') {
      products.sort((a, b) => a.effectivePrice - b.effectivePrice);
    } else if (sort === 'price_desc') {
      products.sort((a, b) => b.effectivePrice - a.effectivePrice);
    } else if (sort === 'newest') {
      products.sort((a, b) => b.createdAt - a.createdAt);
    } else {
      // popular / bestselling
      products.sort((a, b) => (b.bestseller ? 1 : 0) - (a.bestseller ? 1 : 0) || b.salesCount - a.salesCount);
    }

    const total = products.length;
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));
    const paginated = products.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.json({
      success: true,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      products: paginated,
    });
  } catch (error) {
    next(error);
  }
};

export const getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, published: true }).populate(
      'comboProducts',
      'title slug coverImage pageCount ageGroup category price discountPrice'
    );
    if (!product) {
      return res.status(404).json({ success: false, message: 'E-book not found' });
    }
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

export const getAdminProducts = async (req, res, next) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json({ success: true, products });
  } catch (error) {
    next(error);
  }
};

const parseListField = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try {
    const parsed = JSON.parse(val);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Fallback to newline/comma separated
  }
  return String(val)
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);
};

export const createProduct = async (req, res, next) => {
  try {
    const {
      title,
      description,
      price,
      discountPrice,
      ageGroup,
      category,
      pageCount,
      learningBenefits,
      whatsIncluded,
      printingInstructions,
      featured,
      bestseller,
      published,
      isCombo,
      comboProducts,
      freeSamplePageCount,
    } = req.body;

    const isComboBool = isCombo === 'true' || isCombo === true;
    const parsedComboIds = parseListField(comboProducts);

    let coverImage = req.body.coverImageUrl || '';
    if (req.files?.coverImage?.[0]) {
      coverImage = await savePublicImage(req.files.coverImage[0], 'covers');
    }
    if (!coverImage) {
      return res.status(400).json({ success: false, message: 'Product cover image is required' });
    }

    let previewImages = parseListField(req.body.previewImageUrls);
    if (req.files?.previewImages?.length) {
      const uploadedPreviews = await Promise.all(
        req.files.previewImages.map((f) => savePublicImage(f, 'previews'))
      );
      previewImages = [...previewImages, ...uploadedPreviews];
    }

    let pdfMeta = { storageKey: '', provider: 'local', fileName: '', fileSize: 0 };
    if (req.files?.pdfFile?.[0]) {
      pdfMeta = await savePrivatePdf(req.files.pdfFile[0].buffer, req.files.pdfFile[0].originalname);
    } else if (!isComboBool || parsedComboIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: isComboBool ? 'Please select at least 1 e-book for the combo or upload a PDF' : 'Printable PDF file is required',
      });
    }

    let freeSamplePdf = { url: '', fileName: '', pageCount: Number(freeSamplePageCount) || 0 };
    if (req.files?.freeSampleFile?.[0]) {
      const sampleMeta = await savePublicSamplePdf(req.files.freeSampleFile[0]);
      freeSamplePdf = { ...sampleMeta, pageCount: Number(freeSamplePageCount) || 0 };
    }

    const product = await Product.create({
      title,
      description,
      price: Number(price),
      discountPrice: discountPrice !== undefined && discountPrice !== '' ? Number(discountPrice) : null,
      coverImage,
      previewImages,
      pdfFile: pdfMeta,
      freeSamplePdf,
      isCombo: isComboBool,
      comboProducts: isComboBool ? parsedComboIds : [],
      ageGroup,
      category,
      pageCount: Number(pageCount),
      learningBenefits: parseListField(learningBenefits),
      whatsIncluded: parseListField(whatsIncluded),
      ...(printingInstructions && { printingInstructions }),
      featured: featured === 'true' || featured === true,
      bestseller: bestseller === 'true' || bestseller === true,
      published: published === undefined ? true : published === 'true' || published === true,
    });

    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const fields = ['title', 'description', 'ageGroup', 'category', 'printingInstructions'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) product[f] = req.body[f];
    });

    if (req.body.price !== undefined) product.price = Number(req.body.price);
    if (req.body.discountPrice !== undefined) {
      product.discountPrice = req.body.discountPrice === '' || req.body.discountPrice === null ? null : Number(req.body.discountPrice);
    }
    if (req.body.pageCount !== undefined) product.pageCount = Number(req.body.pageCount);
    if (req.body.learningBenefits !== undefined) product.learningBenefits = parseListField(req.body.learningBenefits);
    if (req.body.whatsIncluded !== undefined) product.whatsIncluded = parseListField(req.body.whatsIncluded);
    if (req.body.featured !== undefined) product.featured = req.body.featured === 'true' || req.body.featured === true;
    if (req.body.bestseller !== undefined) product.bestseller = req.body.bestseller === 'true' || req.body.bestseller === true;
    if (req.body.published !== undefined) product.published = req.body.published === 'true' || req.body.published === true;
    if (req.body.isCombo !== undefined) product.isCombo = req.body.isCombo === 'true' || req.body.isCombo === true;
    if (req.body.comboProducts !== undefined) {
      product.comboProducts = product.isCombo ? parseListField(req.body.comboProducts) : [];
    }
    if (req.body.freeSamplePageCount !== undefined) {
      product.freeSamplePdf = {
        url: product.freeSamplePdf?.url || '',
        fileName: product.freeSamplePdf?.fileName || '',
        publicId: product.freeSamplePdf?.publicId || '',
        viewCount: product.freeSamplePdf?.viewCount || 0,
        pageCount: Number(req.body.freeSamplePageCount) || 0,
      };
    }
    if (req.files?.freeSampleFile?.[0]) {
      const sampleMeta = await savePublicSamplePdf(req.files.freeSampleFile[0]);
      product.freeSamplePdf = {
        ...sampleMeta,
        pageCount: Number(req.body.freeSamplePageCount ?? product.freeSamplePdf?.pageCount) || 0,
        viewCount: product.freeSamplePdf?.viewCount || 0,
      };
    }

    if (req.files?.coverImage?.[0]) {
      product.coverImage = await savePublicImage(req.files.coverImage[0], 'covers');
    } else if (req.body.coverImageUrl) {
      product.coverImage = req.body.coverImageUrl;
    }

    if (req.files?.previewImages?.length) {
      const uploadedPreviews = await Promise.all(
        req.files.previewImages.map((f) => savePublicImage(f, 'previews'))
      );
      product.previewImages = uploadedPreviews;
    }

    if (req.files?.pdfFile?.[0]) {
      const oldKey = product.pdfFile?.storageKey;
      const oldProvider = product.pdfFile?.provider;
      const pdfMeta = await savePrivatePdf(req.files.pdfFile[0].buffer, req.files.pdfFile[0].originalname);
      product.pdfFile = pdfMeta;
      if (oldKey) {
        await deletePrivatePdf(oldKey, oldProvider).catch(() => {});
      }
    }

    await product.save();
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

export const getProductSamplePdf = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, published: true }).select('title slug freeSamplePdf');
    if (!product || !product.freeSamplePdf?.url) {
      return res.status(404).json({ success: false, message: 'Free sample PDF not found' });
    }

    const sampleUrl = product.freeSamplePdf.url;
    const safeName = (product.freeSamplePdf.fileName || `${product.slug}-sample.pdf`).replace(/[^a-zA-Z0-9._-]+/g, '-');

    if (sampleUrl.startsWith('/uploads/')) {
      const filePath = path.join(PUBLIC_UPLOAD_DIR, sampleUrl.replace(/^\/uploads\//, ''));
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, message: 'Sample PDF file missing on server' });
      }
      if (!req.headers.range) {
        Product.updateOne({ _id: product._id }, { $inc: { 'freeSamplePdf.viewCount': 1 } }).catch(() => {});
      }
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return fs.createReadStream(filePath).pipe(res);
    }

    let upstream = await fetch(sampleUrl);
    if (!upstream.ok && sampleUrl.includes('cloudinary.com') && process.env.CLOUDINARY_CLOUD_NAME) {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
      });
      let publicId = product.freeSamplePdf.publicId;
      if (!publicId) {
        const match = sampleUrl.match(/\/raw\/upload\/(?:v\d+\/)?(.+)$/);
        if (match) publicId = decodeURIComponent(match[1]);
      }
      if (publicId) {
        const signedUrl = cloudinary.utils.private_download_url(publicId, '', {
          resource_type: 'raw',
          type: 'upload',
          expires_at: Math.floor(Date.now() / 1000) + 300,
        });
        upstream = await fetch(signedUrl);
      }
    }

    if (!upstream.ok) {
      return res.status(502).json({ success: false, message: 'Unable to load sample PDF from storage' });
    }

    if (!req.headers.range) {
      Product.updateOne({ _id: product._id }, { $inc: { 'freeSamplePdf.viewCount': 1 } }).catch(() => {});
    }
    const arrayBuffer = await upstream.arrayBuffer();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.send(Buffer.from(arrayBuffer));
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    if (product.pdfFile?.storageKey) {
      await deletePrivatePdf(product.pdfFile.storageKey, product.pdfFile.provider).catch(() => {});
    }
    await product.deleteOne();
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};
