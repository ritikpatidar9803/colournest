import { usePageMeta } from '../utils/seo';

const LEGAL_CONTENT = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'When you browse or purchase digital e-books on ColourNest.in, we collect your name, email address, optional phone number, and city/state for order processing, digital delivery, and customer support. Payment card/UPI details are processed securely by Razorpay and are never stored on our servers.',
      },
      {
        heading: '2. How We Use Your Data',
        body: 'We use your email to deliver instant PDF download links, send order receipts, enable re-downloads in your account, and—only if you opt in—share free printable worksheets and new product updates.',
      },
      {
        heading: '3. Data Security & Cookies',
        body: 'We use encrypted HTTPS, JWT authentication, and private signed URLs to protect your account and digital purchases. Essential local storage is used to remember your shopping cart.',
      },
      {
        heading: '4. Contact for Privacy Requests',
        body: 'To request deletion or correction of your personal data, please email hello@colournest.in.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Digital Products Only',
        body: 'All products sold on ColourNest.in are downloadable digital PDF files. No physical books or printed materials are shipped.',
      },
      {
        heading: '2. Personal & Family License',
        body: 'Your purchase grants a non-exclusive, non-transferable license to download and print the PDF e-books for personal, family, or home-schooling use. Reselling, redistributing, uploading to public websites, or commercial printing is strictly prohibited.',
      },
      {
        heading: '3. Pricing & Payments',
        body: 'All prices are listed in Indian Rupees (INR). Payments are securely processed via Razorpay.',
      },
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Digital Product Disclosure',
        body: 'All ColourNest.in products are digital downloadable PDF e-books delivered instantaneously upon payment confirmation. This is clearly disclosed on every product page and at checkout prior to purchase.',
      },
      {
        heading: '2. Non-Refundable Once Delivered',
        body: 'Because digital PDFs cannot be returned once downloaded or unlocked, orders are generally non-cancellable and non-refundable after successful delivery.',
      },
      {
        heading: '3. Exceptions & Support Guarantee',
        body: 'In accordance with fair consumer protection practices, if you experience a duplicate payment, an accidental double order, a corrupted file, or are unable to access your download, please write to hello@colournest.in within 7 days with your Order ID. We will promptly resolve the technical issue or process a full refund back to your original payment method via Razorpay within 5–7 business days.',
      },
    ],
  },
  shipping: {
    title: 'Shipping & Digital Delivery Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Zero Physical Shipping',
        body: 'ColourNest.in sells 100% digital printable PDF e-books. No physical items are shipped, and ₹0 shipping fee is charged on all orders.',
      },
      {
        heading: '2. Instant Delivery Timeline',
        body: 'Immediately after successful Razorpay payment verification, your PDF download buttons appear on the Order Success screen, and a confirmation email with download links is sent to your checkout email address.',
      },
      {
        heading: '3. Re-Downloading Your Books',
        body: 'You can re-download your purchased e-books anytime by logging into your ColourNest.in account and visiting "My Downloads".',
      },
    ],
  },
};

export default function LegalPage({ type }) {
  const doc = LEGAL_CONTENT[type] || LEGAL_CONTENT.privacy;

  usePageMeta({
    title: `${doc.title} | ColourNest.in`,
    description: `${doc.title} for ColourNest.in digital printable kids e-books.`,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-soft p-8 sm:p-12">
        <span className="text-xs font-extrabold uppercase tracking-wider text-brand-purple">
          Last Updated: {doc.updated}
        </span>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-brand-navy">{doc.title}</h1>

        <div className="mt-8 space-y-6">
          {doc.sections.map((sec, idx) => (
            <div key={idx}>
              <h2 className="font-display text-xl font-bold text-brand-navy">{sec.heading}</h2>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-gray-600">{sec.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
