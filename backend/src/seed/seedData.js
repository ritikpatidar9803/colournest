import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import { PUBLIC_UPLOAD_DIR, savePrivatePdf } from '../config/storage.js';
import { generateSampleEbookPdfBuffer } from '../utils/pdfGenerator.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import Settings from '../models/Settings.js';
import Order from '../models/Order.js';
import Download from '../models/Download.js';

const wrapSvgTitle = (text, maxChars = 24) => {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  if (lines.length > 2) {
    lines[1] = `${lines.slice(1).join(' ').slice(0, maxChars - 1)}…`;
    return lines.slice(0, 2);
  }
  return lines;
};

const createCoverSvg = ({ title, subtitle, ageGroup, bg1, bg2, accent, motif }) => {
  const titleLines = wrapSvgTitle(title, 25).map((l) => l.replace(/&/g, '&amp;'));
  const safeSub = subtitle.replace(/&/g, '&amp;');
  const titleMarkup =
    titleLines.length === 2
      ? `<text x="300" y="548" font-family="Arial, sans-serif" font-size="25" font-weight="800" fill="#25233A" text-anchor="middle">${titleLines[0]}</text>
         <text x="300" y="580" font-family="Arial, sans-serif" font-size="25" font-weight="800" fill="#25233A" text-anchor="middle">${titleLines[1]}</text>`
      : `<text x="300" y="566" font-family="Arial, sans-serif" font-size="26" font-weight="800" fill="#25233A" text-anchor="middle">${titleLines[0]}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 760" width="600" height="760">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="600" height="760" rx="36" fill="url(#g)"/>
  <rect x="24" y="24" width="552" height="712" rx="28" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="14 8" opacity="0.7"/>
  <rect x="44" y="44" width="170" height="42" rx="21" fill="#FFFFFF" opacity="0.92"/>
  <text x="129" y="71" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#25233A" text-anchor="middle">Ages ${ageGroup} Yrs</text>
  <circle cx="300" cy="300" r="142" fill="#FFFFFF" opacity="0.88"/>
  <circle cx="300" cy="300" r="118" fill="${accent}" opacity="0.25"/>
  ${motif}
  <rect x="44" y="498" width="512" height="210" rx="24" fill="#FFFFFF" opacity="0.96"/>
  ${titleMarkup}
  <text x="300" y="618" font-family="Arial, sans-serif" font-size="17" font-weight="600" fill="#6B7280" text-anchor="middle">${safeSub}</text>
  <rect x="195" y="644" width="210" height="40" rx="20" fill="#8B5CF6"/>
  <text x="300" y="670" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#FFFFFF" text-anchor="middle">COLOURNEST.IN PDF</text>
</svg>`;
};

const createPreviewSvg = ({ title, pageLabel, promptText }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <rect width="600" height="800" fill="#FFFFFF"/>
  <rect x="28" y="28" width="544" height="744" rx="20" fill="none" stroke="#25233A" stroke-width="4"/>
  <text x="300" y="78" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#8B5CF6" text-anchor="middle">${pageLabel}</text>
  <text x="300" y="114" font-family="Arial, sans-serif" font-size="24" font-weight="800" fill="#25233A" text-anchor="middle">${promptText}</text>
  <circle cx="300" cy="340" r="110" fill="none" stroke="#25233A" stroke-width="5"/>
  <circle cx="262" cy="315" r="14" fill="none" stroke="#25233A" stroke-width="4"/>
  <circle cx="338" cy="315" r="14" fill="none" stroke="#25233A" stroke-width="4"/>
  <path d="M250 375 Q300 420 350 375" fill="none" stroke="#25233A" stroke-width="5" stroke-linecap="round"/>
  <rect x="140" y="500" width="320" height="140" rx="22" fill="none" stroke="#25233A" stroke-width="4" stroke-dasharray="12 8"/>
  <text x="300" y="578" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#9CA3AF" text-anchor="middle">SAMPLE PREVIEW PAGE</text>
  <text x="300" y="738" font-family="Arial, sans-serif" font-size="14" fill="#9CA3AF" text-anchor="middle">${title.replace(/&/g, '&amp;')} • ColourNest.in Preview</text>
</svg>`;

const sampleCatalog = [
  {
    title: 'My First Big Animals Colouring Book',
    subtitle: '35 Bold & Easy Animal Pages',
    description:
      'Specially crafted for toddlers aged 2–3 years! Features extra-thick outlines and adorable friendly animals—elephants, lions, pandas, ducks, and bunnies—that help little hands build grip strength and colour confidence.',
    price: 199,
    discountPrice: 99,
    ageGroup: '2-3',
    category: 'Colouring Books',
    pageCount: 35,
    featured: true,
    bestseller: true,
    bg1: '#EDE9FE',
    bg2: '#FCE7F3',
    accent: '#8B5CF6',
    motif: `<circle cx="300" cy="310" r="65" fill="#FDE68A" stroke="#25233A" stroke-width="5"/><circle cx="240" cy="255" r="24" fill="#F9A8D4" stroke="#25233A" stroke-width="4"/><circle cx="360" cy="255" r="24" fill="#F9A8D4" stroke="#25233A" stroke-width="4"/><circle cx="278" cy="300" r="7" fill="#25233A"/><circle cx="322" cy="300" r="7" fill="#25233A"/><path d="M278 332 Q300 352 322 332" fill="none" stroke="#25233A" stroke-width="5" stroke-linecap="round"/>`,
    learningBenefits: [
      'Builds early crayon grip and hand-eye coordination',
      'Introduces 35+ familiar animals and their names',
      'Encourages screen-free creative play',
    ],
    whatsIncluded: [
      '35 high-resolution A4 printable colouring pages',
      'Cover page with "This Book Belongs To" nameplate',
      'Instant PDF download for unlimited home printing',
    ],
  },
  {
    title: 'Happy Alphabet A–Z Tracing & Colouring',
    subtitle: '52 Phonics & Letter Practice Pages',
    description:
      'Make learning ABCs joyful! Each letter from A to Z gets two engaging pages: a large bubble letter to colour with cute illustrations, plus guided dotted tracing lines for neat handwriting practice.',
    price: 249,
    discountPrice: 129,
    ageGroup: '3-4',
    category: 'Alphabet Books',
    pageCount: 52,
    featured: true,
    bestseller: true,
    bg1: '#FEF3C7',
    bg2: '#FCE7F3',
    accent: '#F59E0B',
    motif: `<text x="300" y="345" font-family="Arial, sans-serif" font-size="130" font-weight="900" fill="#8B5CF6" stroke="#25233A" stroke-width="5" text-anchor="middle">ABC</text>`,
    learningBenefits: [
      'Alphabet recognition & phonics association',
      'Pre-writing pencil control with guided arrows',
      'Vocabulary building with everyday Indian objects',
    ],
    whatsIncluded: [
      '52 printable A4 pages (2 pages per letter A–Z)',
      'Uppercase & lowercase tracing sheets',
      'Bonus A–Z completion certificate',
    ],
  },
  {
    title: 'Playful Numbers 1–20 Counting Workbook',
    subtitle: '40 Counting, Tracing & Dot-to-Dot Pages',
    description:
      'Turn early math into playtime! Kids count colourful fruits, stars, and animals, trace numbers 1 to 20, and solve gentle matching puzzles designed for preschoolers.',
    price: 229,
    discountPrice: 119,
    ageGroup: '3-4',
    category: 'Number Activities',
    pageCount: 40,
    featured: true,
    bestseller: true,
    bg1: '#DBEAFE',
    bg2: '#EDE9FE',
    accent: '#3B82F6',
    motif: `<text x="300" y="345" font-family="Arial, sans-serif" font-size="135" font-weight="900" fill="#FDE68A" stroke="#25233A" stroke-width="5" text-anchor="middle">123</text>`,
    learningBenefits: [
      'Confident counting from 1 to 20',
      'Number formation and stroke order',
      'Early comparison & quantity matching skills',
    ],
    whatsIncluded: [
      '40 A4 printable number & counting worksheets',
      'Count-and-colour star & fruit activities',
      'Number flashcards cut-out sheet',
    ],
  },
  {
    title: 'Pre-Writing Lines, Curves & Shapes Tracing',
    subtitle: '30 Motor Skills Practice Sheets',
    description:
      'The ideal first workbook before formal writing! Packed with wavy paths, zig-zags, loops, circles, squares, and cute mazes to strengthen little fingers.',
    price: 179,
    discountPrice: 89,
    ageGroup: '2-3',
    category: 'Tracing Worksheets',
    pageCount: 30,
    featured: false,
    bestseller: true,
    bg1: '#FCE7F3',
    bg2: '#FEF3C7',
    accent: '#EC4899',
    motif: `<path d="M200 330 Q250 230 300 330 T400 330" fill="none" stroke="#8B5CF6" stroke-width="12" stroke-linecap="round"/><circle cx="200" cy="330" r="14" fill="#FDE68A" stroke="#25233A" stroke-width="4"/><circle cx="400" cy="330" r="14" fill="#F9A8D4" stroke="#25233A" stroke-width="4"/>`,
    learningBenefits: [
      'Develops fine motor muscles for pencil grip',
      'Improves focus and left-to-right tracking',
      'Teaches basic shapes: circle, square, triangle, star',
    ],
    whatsIncluded: [
      '30 progressive tracing worksheets',
      'Printable shape-matching game',
      'Reusable if laminated for dry-erase markers',
    ],
  },
  {
    title: 'Indian Festivals & Culture Colouring Fiesta',
    subtitle: '36 Vibrant Cultural Colouring Pages',
    description:
      'Celebrate Diwali diyas, Holi colours, Ganesh Chaturthi, Kite Flying, Rangoli patterns, and traditional sweets! A joyful way for kids aged 4–5 to connect with Indian traditions.',
    price: 249,
    discountPrice: 139,
    ageGroup: '4-5',
    category: 'Colouring Books',
    pageCount: 36,
    featured: true,
    bestseller: false,
    bg1: '#FFEDD5',
    bg2: '#FCE7F3',
    accent: '#F97316',
    motif: `<path d="M220 330 Q300 410 380 330 Z" fill="#F59E0B" stroke="#25233A" stroke-width="5"/><path d="M300 220 Q335 280 300 320 Q265 280 300 220 Z" fill="#FDE68A" stroke="#25233A" stroke-width="5"/>`,
    learningBenefits: [
      'Cultural awareness & storytelling with parents',
      'Pattern recognition with simple mandala/rangoli art',
      'Creative colour combinations',
    ],
    whatsIncluded: [
      '36 festive colouring pages',
      'Kid-friendly festival facts on each page',
      'Printable Diwali greeting card template',
    ],
  },
  {
    title: 'Brainy Mazes, Spot-the-Difference & Logic Pack',
    subtitle: '45 Screen-Free Brain Boosters',
    description:
      'Keep curious 4–5 year olds happily engaged during travel, weekends, or rainy afternoons! Includes mazes, shadow matching, odd-one-out, and pattern completion.',
    price: 269,
    discountPrice: 149,
    ageGroup: '4-5',
    category: 'Activity Books',
    pageCount: 45,
    featured: true,
    bestseller: true,
    bg1: '#D1FAE5',
    bg2: '#DBEAFE',
    accent: '#10B981',
    motif: `<rect x="235" y="245" width="130" height="130" rx="22" fill="#8B5CF6" stroke="#25233A" stroke-width="5"/><path d="M265 310 L290 335 L340 280" fill="none" stroke="#FDE68A" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`,
    learningBenefits: [
      'Sharpens logical thinking and problem-solving',
      'Boosts visual discrimination and patience',
      'Ideal screen-free travel & quiet-time pack',
    ],
    whatsIncluded: [
      '45 varied brain-teaser worksheets',
      'Easy, Medium & Challenge difficulty levels',
      'Parent answer key at the end',
    ],
  },
  {
    title: 'Space, Dinosaurs & Super Vehicles Mega Pack',
    subtitle: '50 Adventure Colouring & Activity Pages',
    description:
      'Blast off into space, meet friendly T-Rexes, and colour fire trucks and trains! Tailored for 5–6 year olds who love detailed scenes, word searches, and creative prompts.',
    price: 299,
    discountPrice: 149,
    ageGroup: '5-6',
    category: 'Colouring Books',
    pageCount: 50,
    featured: true,
    bestseller: true,
    bg1: '#E0E7FF',
    bg2: '#EDE9FE',
    accent: '#6366F1',
    motif: `<polygon points="300,210 340,330 260,330" fill="#F9A8D4" stroke="#25233A" stroke-width="5"/><circle cx="300" cy="285" r="18" fill="#FDE68A" stroke="#25233A" stroke-width="4"/><path d="M260 330 L240 375 L280 350 M340 330 L360 375 L320 350" fill="#8B5CF6" stroke="#25233A" stroke-width="4"/>`,
    learningBenefits: [
      'Sparks curiosity in science, space, and nature',
      'Improves attention to detail for school readiness',
      'Encourages imaginative storytelling',
    ],
    whatsIncluded: [
      '50 high-detail A4 colouring & puzzle pages',
      'Space & Dinosaur fact corners',
      'Printable bookmark cut-outs',
    ],
  },
  {
    title: 'Kindergarten Readiness All-in-One Printable Bundle',
    subtitle: '60 Sight Words, Simple Addition & Logic Sheets',
    description:
      'Everything your 5–6 year old needs for Big School! Covers sight words, CVC reading, single-digit addition/subtraction, clock time basics, and reward sticker charts.',
    price: 349,
    discountPrice: 179,
    ageGroup: '5-6',
    category: 'Educational Printables',
    pageCount: 60,
    featured: true,
    bestseller: false,
    bg1: '#FEF3C7',
    bg2: '#D1FAE5',
    accent: '#8B5CF6',
    motif: `<circle cx="300" cy="310" r="78" fill="#FDE68A" stroke="#25233A" stroke-width="5"/><text x="300" y="328" font-family="Arial, sans-serif" font-size="48" font-weight="900" fill="#25233A" text-anchor="middle">A+1</text>`,
    learningBenefits: [
      'Phonics, sight words & early sentence building',
      'Addition & subtraction with visual pictures',
      'Builds school confidence in 15 mins a day',
    ],
    whatsIncluded: [
      '60 structured kindergarten worksheets',
      'Weekly progress & star reward chart',
      'Unlimited family reprints',
    ],
  },
];

const seed = async () => {
  await connectDB();
  console.log('Seeding ColourNest database...');

  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Coupon.deleteMany({}),
    Settings.deleteMany({}),
    Order.deleteMany({}),
    Download.deleteMany({}),
  ]);

  // 1. Admin & Sample Customer
  const adminUser = await User.create({
    name: process.env.ADMIN_NAME || 'ColourNest Admin',
    email: process.env.ADMIN_EMAIL || 'admin@colournest.in',
    password: process.env.ADMIN_PASSWORD || 'Admin@ColourNest2026',
    phone: '+91 98765 43210',
    role: 'admin',
  });

  const sampleCustomer = await User.create({
    name: 'Priya Sharma',
    email: 'priya@example.com',
    password: 'Parent@123',
    phone: '+91 98201 11223',
    role: 'customer',
  });

  // 2. Products + SVG Covers + SVG Previews + Private Printable PDFs
  const coversDir = path.join(PUBLIC_UPLOAD_DIR, 'covers');
  const previewsDir = path.join(PUBLIC_UPLOAD_DIR, 'previews');
  [coversDir, previewsDir].forEach((d) => fs.mkdirSync(d, { recursive: true }));

  const createdProducts = [];
  for (let idx = 0; idx < sampleCatalog.length; idx++) {
    const item = sampleCatalog[idx];
    const slugBase = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const coverFileName = `${slugBase}-cover.svg`;
    fs.writeFileSync(path.join(coversDir, coverFileName), createCoverSvg(item));

    const preview1 = `${slugBase}-p1.svg`;
    const preview2 = `${slugBase}-p2.svg`;
    fs.writeFileSync(
      path.join(previewsDir, preview1),
      createPreviewSvg({ title: item.title, pageLabel: 'Preview Page 1', promptText: 'Trace, Colour & Have Fun!' })
    );
    fs.writeFileSync(
      path.join(previewsDir, preview2),
      createPreviewSvg({ title: item.title, pageLabel: 'Preview Page 2', promptText: 'Creative Activity Sheet' })
    );

    const pdfBuffer = await generateSampleEbookPdfBuffer({
      title: item.title,
      ageGroup: item.ageGroup,
      category: item.category,
      pageCount: item.pageCount,
    });
    const pdfMeta = await savePrivatePdf(pdfBuffer, `${slugBase}.pdf`);

    const prod = await Product.create({
      title: item.title,
      description: item.description,
      price: item.price,
      discountPrice: item.discountPrice,
      coverImage: `/uploads/covers/${coverFileName}`,
      previewImages: [`/uploads/previews/${preview1}`, `/uploads/previews/${preview2}`],
      pdfFile: pdfMeta,
      ageGroup: item.ageGroup,
      category: item.category,
      pageCount: item.pageCount,
      learningBenefits: item.learningBenefits,
      whatsIncluded: item.whatsIncluded,
      featured: item.featured,
      bestseller: item.bestseller,
      published: true,
      salesCount: 25 + (8 - idx) * 11,
    });
    createdProducts.push(prod);
  }

  // 3. Coupons
  const futureDate = new Date();
  futureDate.setFullYear(futureDate.getFullYear() + 1);
  await Coupon.insertMany([
    {
      code: 'WELCOME20',
      discountType: 'percentage',
      discountValue: 20,
      minOrderValue: 99,
      expiryDate: futureDate,
      usageLimit: 500,
      isActive: true,
    },
    {
      code: 'NEST50',
      discountType: 'fixed',
      discountValue: 50,
      minOrderValue: 199,
      expiryDate: futureDate,
      usageLimit: 200,
      isActive: true,
    },
    {
      code: 'KIDS15',
      discountType: 'percentage',
      discountValue: 15,
      minOrderValue: 0,
      expiryDate: futureDate,
      usageLimit: 1000,
      isActive: true,
    },
  ]);

  // 4. Website Settings
  await Settings.create({
    key: 'site_settings',
    announcementText: 'Fun Learning Starts Here! Affordable Printable E-Books for Kids. Use WELCOME20 for 20% OFF!',
    announcementActive: true,
    heroHeading: 'Little Hands, Big Creativity!',
    heroSubheading:
      'Discover fun-filled colouring books and printable activities designed to make learning exciting for little ones.',
    testimonials: [
      {
        name: 'Ananya Deshmukh',
        city: 'Pune',
        childAge: 'Mom of 3-year-old',
        rating: 5,
        comment:
          'We printed the Animal Colouring Book right after breakfast! My daughter spent an entire hour happily colouring without asking for a phone.',
      },
      {
        name: 'Rohan & Meera Kapoor',
        city: 'Bengaluru',
        childAge: 'Parents of 5-year-old',
        rating: 5,
        comment:
          'Super affordable and crisp A4 print quality. Whenever we travel, I just print 10 sheets from the Brainy Mazes pack.',
      },
      {
        name: 'Sneha Nair',
        city: 'Kochi',
        childAge: 'Mom of 4-year-old',
        rating: 5,
        comment:
          'The Alphabet & Numbers books are thoughtfully designed—big outlines, clean fonts, and instant download after UPI payment.',
      },
    ],
    faqs: [
      {
        question: 'How will I receive my colouring books after payment?',
        answer:
          'Immediately after completing your payment via UPI, Card, or NetBanking on Razorpay, you will see instant Download PDF buttons on the Order Success page and receive an email with your download links. You can also access them anytime under My Downloads.',
      },
      {
        question: 'Are these physical books or digital PDFs?',
        answer:
          'All ColourNest products are 100% digital printable PDF e-books. No physical item will be shipped. You can download and print them at home or at any local print shop as many times as you like for personal family use.',
      },
      {
        question: 'What paper size should I use for printing?',
        answer:
          'Every PDF is formatted for standard A4 paper (also prints cleanly on US Letter using "Fit to Page"). For crayons and sketch pens, 90–120 GSM paper works wonderfully.',
      },
      {
        question: 'Can I re-download my purchased books later?',
        answer:
          'Yes! Simply log in to your ColourNest account with the email used at checkout and visit "My Downloads" to generate fresh secure download links anytime.',
      },
      {
        question: 'What is your refund policy for digital products?',
        answer:
          'Because digital PDFs are delivered instantaneously upon purchase, completed downloads are generally non-refundable. However, if you experience a duplicate charge or a technical issue accessing your file, email hello@colournest.in within 7 days and we will resolve it promptly.',
      },
    ],
  });

  // 5. Sample Historical Orders for Analytics & Demo Customer Account
  const now = new Date();
  const sampleOrdersData = [
    {
      user: sampleCustomer._id,
      customerName: sampleCustomer.name,
      customerEmail: sampleCustomer.email,
      customerPhone: sampleCustomer.phone,
      billingCity: 'Mumbai',
      billingState: 'Maharashtra',
      products: [
        {
          product: createdProducts[0]._id,
          title: createdProducts[0].title,
          slug: createdProducts[0].slug,
          coverImage: createdProducts[0].coverImage,
          price: createdProducts[0].price,
          discountPrice: createdProducts[0].discountPrice,
          effectivePrice: createdProducts[0].effectivePrice,
          quantity: 1,
        },
        {
          product: createdProducts[1]._id,
          title: createdProducts[1].title,
          slug: createdProducts[1].slug,
          coverImage: createdProducts[1].coverImage,
          price: createdProducts[1].price,
          discountPrice: createdProducts[1].discountPrice,
          effectivePrice: createdProducts[1].effectivePrice,
          quantity: 1,
        },
      ],
      subtotal: 228,
      discountAmount: 46,
      couponCode: 'WELCOME20',
      totalAmount: 182,
      razorpayOrderId: 'order_seed_1001',
      razorpayPaymentId: 'pay_seed_1001',
      paymentStatus: 'paid',
      orderStatus: 'completed',
      paidAt: now,
      createdAt: now,
    },
    {
      user: null,
      customerName: 'Vikram Joshi',
      customerEmail: 'vikram.j@example.com',
      billingCity: 'Delhi',
      billingState: 'Delhi',
      products: [
        {
          product: createdProducts[6]._id,
          title: createdProducts[6].title,
          slug: createdProducts[6].slug,
          coverImage: createdProducts[6].coverImage,
          price: createdProducts[6].price,
          discountPrice: createdProducts[6].discountPrice,
          effectivePrice: createdProducts[6].effectivePrice,
          quantity: 1,
        },
      ],
      subtotal: 149,
      discountAmount: 0,
      totalAmount: 149,
      razorpayOrderId: 'order_seed_1002',
      razorpayPaymentId: 'pay_seed_1002',
      paymentStatus: 'paid',
      orderStatus: 'completed',
      paidAt: new Date(now.getFullYear(), now.getMonth() - 1, 14),
      createdAt: new Date(now.getFullYear(), now.getMonth() - 1, 14),
    },
    {
      user: null,
      customerName: 'Divya Menon',
      customerEmail: 'divya.m@example.com',
      billingCity: 'Chennai',
      billingState: 'Tamil Nadu',
      products: [
        {
          product: createdProducts[7]._id,
          title: createdProducts[7].title,
          slug: createdProducts[7].slug,
          coverImage: createdProducts[7].coverImage,
          price: createdProducts[7].price,
          discountPrice: createdProducts[7].discountPrice,
          effectivePrice: createdProducts[7].effectivePrice,
          quantity: 1,
        },
      ],
      subtotal: 179,
      discountAmount: 0,
      totalAmount: 179,
      razorpayOrderId: 'order_seed_1003',
      razorpayPaymentId: 'pay_seed_1003',
      paymentStatus: 'paid',
      orderStatus: 'completed',
      paidAt: new Date(now.getFullYear(), now.getMonth() - 2, 20),
      createdAt: new Date(now.getFullYear(), now.getMonth() - 2, 20),
    },
  ];

  for (const od of sampleOrdersData) {
    const order = await Order.create(od);
    for (const item of order.products) {
      await Download.create({
        user: order.user,
        customerEmail: order.customerEmail,
        product: item.product,
        order: order._id,
        downloadCount: 1,
        lastDownloadedAt: order.paidAt,
      });
    }
  }

  console.log(`Seeded ${createdProducts.length} e-books, 3 coupons, admin (${adminUser.email}), and customer (${sampleCustomer.email}).`);
  await mongoose.connection.close();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
