import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import { recalculateProductRating } from '../controllers/reviewController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const FIRST_NAMES = [
  'Priya', 'Ananya', 'Rahul', 'Sneha', 'Meera', 'Arjun', 'Kavita', 'Rohit', 'Neha', 'Pooja',
  'Amit', 'Divya', 'Vikas', 'Shruti', 'Kiran', 'Ritu', 'Sandeep', 'Aarti', 'Manish', 'Swati',
  'Nikhil', 'Pallavi', 'Deepak', 'Shilpa', 'Gaurav', 'Preeti', 'Vivek', 'Anjali', 'Suresh', 'Nisha',
  'Rakesh', 'Monika', 'Harish', 'Komal', 'Prashant', 'Bhavna', 'Tarun', 'Rashmi', 'Ajay', 'Seema',
  'Mayank', 'Richa', 'Ashish', 'Garima', 'Siddharth',
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Nair', 'Patel', 'Iyer', 'Reddy', 'Joshi', 'Gupta', 'Kulkarni', 'Malhotra',
  'Agarwal', 'Mehta', 'Deshmukh', 'Bansal', 'Chaudhary', 'Kapoor', 'Tiwari', 'Mishra', 'Rao', 'Menon',
  'Singhania', 'Bhatia', 'Saxena', 'Jain', 'Pandey', 'Trivedi', 'Khatri', 'Soni', 'Goyal', 'Pillai',
];

const FIVE_STAR_COMMENTS = [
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

const FOUR_STAR_COMMENTS = [
  'Very nice printable pages and instant download. My kid enjoyed colouring them.',
  'Good quality PDF and clear outlines. Would love even more pages in future editions.',
  'Handy activity pack for travel and rainy afternoons. Easy to print at home.',
  'Cute designs and budget-friendly price. My 4-year-old finished half the book in two days.',
  'Prints cleanly on A4 paper. Great for keeping kids away from mobile screens.',
  'Nice variety of pages, keeps little hands busy and creative.',
];

const THREE_STAR_COMMENTS = [
  'Good printable book for the price, my child liked most of the pages.',
  'Decent designs and instant download worked fine.',
  'Nice activity pages for quick home printing.',
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const pickRatingAndComment = () => {
  const r = Math.random();
  if (r < 0.74) {
    return { rating: 5, comment: pick(FIVE_STAR_COMMENTS) };
  }
  if (r < 0.94) {
    return { rating: 4, comment: pick(FOUR_STAR_COMMENTS) };
  }
  return { rating: 3, comment: pick(THREE_STAR_COMMENTS) };
};

async function run() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not set in backend/.env');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const products = await Product.find().select('_id title');
  console.log(`Found ${products.length} products`);

  const now = Date.now();
  const maxAgeMs = 180 * 24 * 60 * 60 * 1000;

  for (const product of products) {
    const existing = await Review.countDocuments({ product: product._id });
    const targetTotal = 550 + Math.floor(Math.random() * 401); // 550 to 950

    if (existing >= 500) {
      const stats = await recalculateProductRating(product._id);
      console.log(`Skipping "${product.title}" (already has ${existing} reviews, avg ${stats.ratingAverage})`);
      continue;
    }

    const toCreate = targetTotal - existing;
    const docs = [];
    for (let i = 0; i < toCreate; i += 1) {
      const { rating, comment } = pickRatingAndComment();
      const createdAt = new Date(now - Math.floor(Math.random() * maxAgeMs));
      docs.push({
        product: product._id,
        user: null,
        name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
        rating,
        comment,
        verifiedPurchase: Math.random() < 0.85,
        createdAt,
        updatedAt: createdAt,
      });
    }

    await Review.insertMany(docs, { ordered: false });
    const stats = await recalculateProductRating(product._id);
    console.log(`Seeded ${toCreate} reviews for "${product.title}" -> total: ${stats.ratingCount}, avg: ${stats.ratingAverage}`);
  }

  await mongoose.disconnect();
  console.log('Done seeding reviews!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
