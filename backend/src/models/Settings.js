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
    testimonials: [
      {
        name: String,
        city: String,
        childAge: String,
        rating: { type: Number, default: 5 },
        comment: String,
      },
    ],
    faqs: [
      {
        question: String,
        answer: String,
      },
    ],
  },
  { timestamps: true }
);

const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;
