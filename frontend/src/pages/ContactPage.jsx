import { useState } from 'react';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import api from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { useCart } from '../context/CartContext';
import { usePageMeta } from '../utils/seo';

export default function ContactPage() {
  const { settings } = useSettings();
  const { showToast } = useCart();

  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  usePageMeta({
    title: 'Contact Us | ColourNest.in',
    description: 'Have questions about your printable PDF download or bulk school packs? Reach out to ColourNest.',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post('/settings/contact', form);
      showToast(data.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="font-display text-4xl font-bold text-brand-navy">Contact Us</h1>
        <p className="mt-2 text-gray-600">
          Need help with a download, payment, or preschool bulk order? We’re happy to help!
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        <div className="space-y-4">
          <div className="card-soft p-6">
            <Mail className="h-6 w-6 text-brand-purple" />
            <h3 className="mt-3 font-display text-lg font-bold">Email Support</h3>
            <p className="mt-1 text-sm text-gray-600">{settings.contactEmail || 'jimmyindia.com@gmail.com'}</p>
          </div>
          <div className="card-soft p-6">
            <Phone className="h-6 w-6 text-brand-purple" />
            <h3 className="mt-3 font-display text-lg font-bold">Phone / WhatsApp</h3>
            <p className="mt-1 text-sm text-gray-600">{settings.contactPhone || '+91 95091 59714'}</p>
          </div>
          <div className="card-soft p-6">
            <MapPin className="h-6 w-6 text-brand-purple" />
            <h3 className="mt-3 font-display text-lg font-bold">Studio Address</h3>
            <p className="mt-1 text-sm text-gray-600">
              {settings.contactAddress || 'Ratlam, Madhya Pradesh, 457001, India'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-2 card-soft p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl font-bold">Send a Message</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your Name"
              className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
            />
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Your Email"
              className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
            />
          </div>
          <input
            type="text"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder="Subject (e.g. Order inquiry, Preschool pack)"
            className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
          />
          <textarea
            rows={5}
            required
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder="How can we help?"
            className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
          />
          <button type="submit" disabled={sending} className="btn-primary px-8 py-3.5">
            <Send className="h-4 w-4" /> {sending ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
}
