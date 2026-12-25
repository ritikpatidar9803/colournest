import Settings from '../models/Settings.js';
import Subscriber from '../models/Subscriber.js';
import Product from '../models/Product.js';
import { sendEmail, escapeHtml } from '../utils/emailService.js';

const getOrCreateSettings = async () => {
  let settings = await Settings.findOne({ key: 'site_settings' });
  if (!settings) {
    settings = await Settings.create({ key: 'site_settings' });
  }
  return settings;
};

export const getPublicSettings = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
};

export const updateSettings = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const updatable = [
      'announcementText',
      'announcementActive',
      'heroHeading',
      'heroSubheading',
      'heroBannerImage',
      'contactEmail',
      'contactPhone',
      'contactAddress',
      'socialLinks',
      'testimonials',
      'faqs',
    ];
    updatable.forEach((field) => {
      if (req.body[field] !== undefined) {
        settings[field] = req.body[field];
      }
    });
    await settings.save();
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
};

export const subscribeNewsletter = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }
    const existing = await Subscriber.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.json({ success: true, message: 'You are already subscribed to ColourNest updates!' });
    }
    await Subscriber.create({ email: email.toLowerCase().trim() });
    res.status(201).json({
      success: true,
      message: 'Welcome to the ColourNest family! Watch your inbox for freebies and new printables.',
    });
  } catch (error) {
    next(error);
  }
};

export const submitContactForm = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ success: false, message: 'Name, email, and message are required' });
    }
    await sendEmail({
      to: process.env.EMAIL_FROM || 'hello@colournest.in',
      subject: `[ColourNest Contact] ${subject || 'Parent Inquiry'} from ${name}`,
      html: `<p><strong>From:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p><p><strong>Subject:</strong> ${escapeHtml(subject || '-')}</p><p>${escapeHtml(message)}</p>`,
    });
    res.json({ success: true, message: 'Thank you for reaching out! Our team will reply within 24 hours.' });
  } catch (error) {
    next(error);
  }
};

export const getSitemapXml = async (req, res, next) => {
  try {
    const baseUrl = process.env.FRONTEND_URL || 'https://colournest.in';
    const products = await Product.find({ published: true }).select('slug updatedAt');

    const staticPages = [
      '',
      '/shop',
      '/about',
      '/contact',
      '/privacy-policy',
      '/terms-and-conditions',
      '/refund-policy',
      '/shipping-policy',
    ];

    const urls = staticPages
      .map(
        (p) =>
          `<url><loc>${baseUrl}${p}</loc><changefreq>weekly</changefreq><priority>${p === '' ? '1.0' : '0.8'}</priority></url>`
      )
      .concat(
        products.map(
          (prod) =>
            `<url><loc>${baseUrl}/product/${prod.slug}</loc><lastmod>${prod.updatedAt.toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`
        )
      )
      .join('');

    res.setHeader('Content-Type', 'application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  } catch (error) {
    next(error);
  }
};
