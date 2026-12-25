import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site_settings', unique: true },
    announcementText: {
      type: String,
      default: 'Fun Learning Starts Here! Affordable Printable E-Books for Kids.',
    },
    announcementActive: {
      type: Boolean,
      default: true,
    },
    heroHeading: {
      type: String,
      default: 'Little Hands, Big Creativity!',
    },
    heroSubheading: {
      type: String,
      default:
        'Discover fun-filled colouring books and printable activities designed to make learning exciting for little ones.',
    },
    heroBannerImage: {
      type: String,
      default: '',
    },
    contactEmail: {
      type: String,
      default: 'jimmyindia.com@gmail.com',
    },
    contactPhone: {
      type: String,
      default: '+91 95091 59714',
    },
    contactAddress: {
      type: String,
      default: 'Ratlam, Madhya Pradesh, 457001, India',
    },
    socialLinks: {
      instagram: { type: String, default: 'https://www.instagram.com/colournest_in/' },
      facebook: { type: String, default: 'https://www.facebook.com/profile.php?id=61598104587332' },
      pinterest: { type: String, default: 'https://pin.it/4BUeEVRI6' },
    },
    testimonials: {
      type: [
        {
          name: String,
          city: String,
          childAge: String,
          rating: { type: Number, default: 5 },
          comment: String,
        },
      ],
      default: [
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
            'The Alphabet & Numbers books are thoughtfully designed—big outlines, clean fonts, and instant download right after UPI payment.',
        },
        {
          name: 'Pooja Verma',
          city: 'Indore',
          childAge: 'Mom of 2.5-year-old',
          rating: 5,
          comment:
            'My toddler loved the thick-outline shapes! Reprinting pages whenever he wants to try new crayon colours is such a lifesaver.',
        },
        {
          name: 'Karthik Subramanian',
          city: 'Chennai',
          childAge: 'Dad of 6-year-old',
          rating: 5,
          comment:
            'Great value for money. The Kindergarten Readiness worksheets keep our evening routine fun and completely screen-free.',
        },
        {
          name: 'Neha Agarwal',
          city: 'Jaipur',
          childAge: 'Mom of 4-year-old',
          rating: 5,
          comment:
            'Instant PDF delivery worked smoothly, and the Indian Festivals colouring pages sparked so many cute bedtime stories.',
        },
      ],
    },
    faqs: {
      type: [
        {
          question: String,
          answer: String,
        },
      ],
      default: [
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
            'Every PDF is formatted for standard A4 paper (and prints cleanly on US Letter using "Fit to Page"). For crayons and sketch pens, 90–120 GSM paper works wonderfully.',
        },
        {
          question: 'Can I re-download my purchased books later?',
          answer:
            'Yes! Simply log in to your ColourNest account with the email used at checkout and visit "My Downloads" to generate fresh secure download links anytime.',
        },
      ],
    },
  },
  { timestamps: true }
);

const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;
