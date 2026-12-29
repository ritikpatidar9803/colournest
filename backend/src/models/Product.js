import mongoose from 'mongoose';
import slugify from 'slugify';

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [1, 'Price must be at least ₹1'],
    },
    discountPrice: {
      type: Number,
      min: [0, 'Discount price cannot be negative'],
      default: null,
    },
    coverImage: {
      type: String,
      required: [true, 'Cover image is required'],
    },
    previewImages: {
      type: [String],
      default: [],
    },
    pdfFile: {
      storageKey: { type: String, default: '' },
      provider: { type: String, enum: ['local', 's3', 'cloudinary'], default: 'local' },
      fileName: { type: String, default: 'colournest-ebook.pdf' },
      fileSize: { type: Number, default: 0 },
    },
    freeSamplePdf: {
      url: { type: String, default: '' },
      fileName: { type: String, default: '' },
      publicId: { type: String, default: '' },
      pageCount: { type: Number, default: 0 },
      viewCount: { type: Number, default: 0 },
    },
    isAllAccessPass: {
      type: Boolean,
      default: false,
    },
    ageGroup: {
      type: String,
      required: true,
      enum: ['2-3', '3-4', '4-5', '5-6'],
      index: true,
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Colouring Books',
        'Activity Books',
        'Tracing Worksheets',
      ],
      index: true,
    },
    pageCount: {
      type: Number,
      required: true,
      min: [1, 'Page count must be at least 1'],
    },
    learningBenefits: {
      type: [String],
      default: [],
    },
    whatsIncluded: {
      type: [String],
      default: [],
    },
    printingInstructions: {
      type: String,
      default:
        'Print at home on standard A4 or US Letter paper (80–120 GSM recommended for crayons, colour pencils, and sketch pens). Select "Fit to Page" in your printer dialog.',
    },
    featured: {
      type: Boolean,
      default: false,
    },
    bestseller: {
      type: Boolean,
      default: false,
    },
    published: {
      type: Boolean,
      default: true,
    },
    ratingAverage: {
      type: Number,
      default: 4.8,
    },
    ratingCount: {
      type: Number,
      default: 0,
    },
    salesCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

productSchema.pre('save', async function () {
  if (this.isModified('title') || !this.slug) {
    let baseSlug = slugify(this.title, { lower: true, strict: true });
    let slug = baseSlug;
    let counter = 1;
    while (await mongoose.models.Product.findOne({ slug, _id: { $ne: this._id } })) {
      slug = `${baseSlug}-${counter++}`;
    }
    this.slug = slug;
  }
});

productSchema.virtual('effectivePrice').get(function () {
  if (this.discountPrice !== null && this.discountPrice !== undefined && this.discountPrice < this.price) {
    return this.discountPrice;
  }
  return this.price;
});

productSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    // Never expose private storageKey in public API responses
    if (ret.pdfFile) {
      ret.pdfFormat = 'High-Resolution Printable PDF (A4)';
      ret.pdfFileSize = ret.pdfFile.fileSize || 0;
      delete ret.pdfFile;
    }
    return ret;
  },
});

const Product = mongoose.model('Product', productSchema);
export default Product;
