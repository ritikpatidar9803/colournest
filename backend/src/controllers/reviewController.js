import Product from '../models/Product.js';
import Review from '../models/Review.js';
import Order from '../models/Order.js';

export const recalculateProductRating = async (productId) => {
  const stats = await Review.aggregate([
    { $match: { product: productId } },
    {
      $group: {
        _id: '$product',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);
  const ratingAverage = stats.length ? Math.round(stats[0].avg * 10) / 10 : 4.8;
  const ratingCount = stats.length ? stats[0].count : 0;
  await Product.updateOne({ _id: productId }, { $set: { ratingAverage, ratingCount } });
  return { ratingAverage, ratingCount };
};

export const getProductReviews = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, published: true }).select(
      '_id ratingAverage ratingCount'
    );
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const [reviews, total, rawDist] = await Promise.all([
      Review.find({ product: product._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('name rating comment verifiedPurchase createdAt')
        .lean(),
      Review.countDocuments({ product: product._id }),
      Review.aggregate([
        { $match: { product: product._id } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
    ]);

    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    rawDist.forEach((d) => {
      if (distribution[d._id] !== undefined) {
        distribution[d._id] = d.count;
      }
    });

    res.json({
      success: true,
      reviews,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      ratingAverage: product.ratingAverage || 4.8,
      ratingCount: product.ratingCount || total,
      distribution,
    });
  } catch (error) {
    next(error);
  }
};

export const createProductReview = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, published: true }).select('_id');
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const reviewerName = String(req.body.name || req.user?.name || '').trim();
    const ratingNum = Number(req.body.rating);
    const commentText = String(req.body.comment || '').trim();

    if (!reviewerName) {
      return res.status(400).json({ success: false, message: 'Please enter your name' });
    }
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ success: false, message: 'Please select a rating between 1 and 5 stars' });
    }
    if (commentText.length < 3) {
      return res.status(400).json({ success: false, message: 'Please write a short review' });
    }

    let verifiedPurchase = false;
    if (req.user?._id) {
      const hasOrder = await Order.exists({
        user: req.user._id,
        paymentStatus: 'paid',
        $or: [{ 'products.product': product._id }, { 'products.isAllAccessPass': true }],
      });
      verifiedPurchase = Boolean(hasOrder);
    }

    const review = await Review.create({
      product: product._id,
      user: req.user?._id || null,
      name: reviewerName.slice(0, 80),
      rating: ratingNum,
      comment: commentText.slice(0, 1000),
      verifiedPurchase,
    });

    const { ratingAverage, ratingCount } = await recalculateProductRating(product._id);

    res.status(201).json({
      success: true,
      review: {
        _id: review._id,
        name: review.name,
        rating: review.rating,
        comment: review.comment,
        verifiedPurchase: review.verifiedPurchase,
        createdAt: review.createdAt,
      },
      ratingAverage,
      ratingCount,
    });
  } catch (error) {
    next(error);
  }
};

const SEED_FIRST_NAMES = [
  'Priya', 'Ananya', 'Rahul', 'Sneha', 'Meera', 'Arjun', 'Kavita', 'Rohit', 'Neha', 'Pooja',
  'Amit', 'Divya', 'Vikas', 'Shruti', 'Kiran', 'Ritu', 'Sandeep', 'Aarti', 'Manish', 'Swati',
  'Nikhil', 'Pallavi', 'Deepak', 'Shilpa', 'Gaurav', 'Preeti', 'Vivek', 'Anjali', 'Suresh', 'Nisha',
  'Rakesh', 'Monika', 'Harish', 'Komal', 'Prashant', 'Bhavna', 'Tarun', 'Rashmi', 'Ajay', 'Seema',
  'Mayank', 'Richa', 'Ashish', 'Garima', 'Siddharth',
];

const SEED_LAST_NAMES = [
  'Sharma', 'Verma', 'Nair', 'Patel', 'Iyer', 'Reddy', 'Joshi', 'Gupta', 'Kulkarni', 'Malhotra',
  'Agarwal', 'Mehta', 'Deshmukh', 'Bansal', 'Chaudhary', 'Kapoor', 'Tiwari', 'Mishra', 'Rao', 'Menon',
  'Singhania', 'Bhatia', 'Saxena', 'Jain', 'Pandey', 'Trivedi', 'Khatri', 'Soni', 'Goyal', 'Pillai',
];

const SEED_5_COMMENTS = [
  'My little one absolutely loved this! Super neat lines and fun to colour.',
  'Instant PDF download worked smoothly. Printed it on A4 sheets and my kid has been busy for hours!',
  'Best screen-free activity for weekends. Very affordable and high print quality.',
  'Bold outlines make it so easy for toddlers to colour inside the lines. Worth every rupee!',
  'My daughter asks to print new pages every evening. Highly recommended for parents.',
  'Clean black-and-white pages that print crisply even on a normal home inkjet printer.',
  'Loved how engaging and age-appropriate the illustrations are. Great buy!',
  'We printed two copies for our twins and they both had a blast. Zero shipping wait!',
  'Super cute drawings and very thoughtfully designed for young kids.',
  'One of the best kids printable books we have bought online. Keeps my child happily engaged.',
  'Great value for money! Easy to download, save on phone, and print anytime.',
  'My son improved his pencil grip and focus so much with these pages.',
];

const SEED_4_COMMENTS = [
  'Very nice printable pages and instant download. My kid enjoyed colouring them.',
  'Good quality PDF and clear outlines. Would love even more pages in future editions.',
  'Handy activity pack for travel and rainy afternoons. Easy to print at home.',
  'Cute designs and budget-friendly price. My 4-year-old finished half the book in two days.',
  'Prints cleanly on A4 paper. Great for keeping kids away from mobile screens.',
  'Nice variety of pages, keeps little hands busy and creative.',
];

const SEED_3_COMMENTS = [
  'Good printable book for the price, my child liked most of the pages.',
  'Decent designs and instant download worked fine.',
  'Nice activity pages for quick home printing.',
];

const pickSeed = (arr) => arr[Math.floor(Math.random() * arr.length)];

export const seedFakeReviewsForProduct = async (productId) => {
  const existing = await Review.countDocuments({ product: productId });
  if (existing >= 500) {
    return recalculateProductRating(productId);
  }

  const targetTotal = 550 + Math.floor(Math.random() * 401); // 550–950 reviews
  const toCreate = targetTotal - existing;
  const now = Date.now();
  const maxAgeMs = 180 * 24 * 60 * 60 * 1000;
  const docs = [];

  for (let i = 0; i < toCreate; i += 1) {
    const r = Math.random();
    let rating = 5;
    let comment = pickSeed(SEED_5_COMMENTS);
    if (r >= 0.74 && r < 0.94) {
      rating = 4;
      comment = pickSeed(SEED_4_COMMENTS);
    } else if (r >= 0.94) {
      rating = 3;
      comment = pickSeed(SEED_3_COMMENTS);
    }
    const createdAt = new Date(now - Math.floor(Math.random() * maxAgeMs));
    docs.push({
      product: productId,
      user: null,
      name: `${pickSeed(SEED_FIRST_NAMES)} ${pickSeed(SEED_LAST_NAMES)}`,
      rating,
      comment,
      verifiedPurchase: Math.random() < 0.85,
      createdAt,
      updatedAt: createdAt,
    });
  }

  await Review.insertMany(docs, { ordered: false });
  return recalculateProductRating(productId);
};

export const seedAllProductsReviews = async (req, res, next) => {
  try {
    const products = await Product.find().select('_id title');
    let seededCount = 0;
    for (const p of products) {
      const existing = await Review.countDocuments({ product: p._id });
      if (existing < 500) {
        await seedFakeReviewsForProduct(p._id);
        seededCount += 1;
      }
    }
    res.json({
      success: true,
      message: `Reviews ready for ${products.length} products (${seededCount} newly populated with 550-950 reviews).`,
      totalProducts: products.length,
      seededCount,
    });
  } catch (error) {
    next(error);
  }
};
