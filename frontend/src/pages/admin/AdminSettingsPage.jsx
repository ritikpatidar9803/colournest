import { useEffect, useState } from 'react';
import { Save, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useCart } from '../../context/CartContext';
import { usePageMeta } from '../../utils/seo';

export default function AdminSettingsPage() {
  const { settings, setSettings } = useSettings();
  const { showToast } = useCart();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  usePageMeta({ title: 'Website Settings | Admin | ColourNest.in' });

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/settings', form);
      setSettings(data.settings);
      showToast('Website settings saved!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const addTestimonial = () => {
    setForm({
      ...form,
      testimonials: [...(form.testimonials || []), { name: '', city: '', childAge: '', rating: 5, comment: '' }],
    });
  };

  const addFaq = () => {
    setForm({
      ...form,
      faqs: [...(form.faqs || []), { question: '', answer: '' }],
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-brand-navy">Website Settings</h2>
          <p className="text-sm text-gray-500">Manage announcements, hero copy, testimonials, FAQs &amp; contact info.</p>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save All'}
        </button>
      </div>

      {/* Banner & Announcement */}
      <div className="card-soft p-6 space-y-4">
        <h3 className="font-display text-lg font-bold">Announcement &amp; Hero</h3>
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={form.announcementActive !== false}
            onChange={(e) => setForm({ ...form, announcementActive: e.target.checked })}
            className="accent-brand-purple"
          />
          <span className="text-sm font-semibold">Show Top Announcement Bar</span>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Announcement Text</label>
          <input
            type="text"
            value={form.announcementText || ''}
            onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
            className="w-full rounded-xl border border-purple-200 px-4 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Hero Heading</label>
          <input
            type="text"
            value={form.heroHeading || ''}
            onChange={(e) => setForm({ ...form, heroHeading: e.target.value })}
            className="w-full rounded-xl border border-purple-200 px-4 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Hero Subheading</label>
          <textarea
            rows={2}
            value={form.heroSubheading || ''}
            onChange={(e) => setForm({ ...form, heroSubheading: e.target.value })}
            className="w-full rounded-xl border border-purple-200 px-4 py-2.5 text-sm"
          />
        </div>
      </div>

      {/* Contact & Social */}
      <div className="card-soft p-6 space-y-4">
        <h3 className="font-display text-lg font-bold">Contact &amp; Social Media</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Contact Email</label>
            <input
              type="email"
              value={form.contactEmail || ''}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="w-full rounded-xl border border-purple-200 px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Contact Phone</label>
            <input
              type="text"
              value={form.contactPhone || ''}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="w-full rounded-xl border border-purple-200 px-4 py-2.5 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Address</label>
          <input
            type="text"
            value={form.contactAddress || ''}
            onChange={(e) => setForm({ ...form, contactAddress: e.target.value })}
            className="w-full rounded-xl border border-purple-200 px-4 py-2.5 text-sm"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {['instagram', 'facebook', 'pinterest'].map((net) => (
            <div key={net}>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">{net}</label>
              <input
                type="url"
                value={form.socialLinks?.[net] || ''}
                onChange={(e) =>
                  setForm({ ...form, socialLinks: { ...(form.socialLinks || {}), [net]: e.target.value } })
                }
                className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Testimonials */}
      <div className="card-soft p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold">Customer Testimonials</h3>
          <button type="button" onClick={addTestimonial} className="btn-secondary text-xs py-1.5 px-3">
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>
        {(form.testimonials || []).map((t, idx) => (
          <div key={idx} className="rounded-2xl border border-purple-100 p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                placeholder="Parent Name"
                value={t.name}
                onChange={(e) => {
                  const next = [...form.testimonials];
                  next[idx] = { ...t, name: e.target.value };
                  setForm({ ...form, testimonials: next });
                }}
                className="rounded-xl border border-purple-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="City"
                value={t.city}
                onChange={(e) => {
                  const next = [...form.testimonials];
                  next[idx] = { ...t, city: e.target.value };
                  setForm({ ...form, testimonials: next });
                }}
                className="rounded-xl border border-purple-200 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  placeholder="e.g. Mom of 4-yr-old"
                  value={t.childAge}
                  onChange={(e) => {
                    const next = [...form.testimonials];
                    next[idx] = { ...t, childAge: e.target.value };
                    setForm({ ...form, testimonials: next });
                  }}
                  className="flex-1 rounded-xl border border-purple-200 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, testimonials: form.testimonials.filter((_, i) => i !== idx) })
                  }
                  className="text-rose-500 p-2"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <textarea
              rows={2}
              placeholder="Testimonial comment..."
              value={t.comment}
              onChange={(e) => {
                const next = [...form.testimonials];
                next[idx] = { ...t, comment: e.target.value };
                setForm({ ...form, testimonials: next });
              }}
              className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm"
            />
          </div>
        ))}
      </div>

      {/* FAQs */}
      <div className="card-soft p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold">FAQ Content</h3>
          <button type="button" onClick={addFaq} className="btn-secondary text-xs py-1.5 px-3">
            <Plus className="h-3.5 w-3.5" /> Add FAQ
          </button>
        </div>
        {(form.faqs || []).map((faq, idx) => (
          <div key={idx} className="rounded-2xl border border-purple-100 p-4 space-y-2">
            <div className="flex gap-2">
              <input
                placeholder="Question"
                value={faq.question}
                onChange={(e) => {
                  const next = [...form.faqs];
                  next[idx] = { ...faq, question: e.target.value };
                  setForm({ ...form, faqs: next });
                }}
                className="flex-1 rounded-xl border border-purple-200 px-3 py-2 text-sm font-semibold"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, faqs: form.faqs.filter((_, i) => i !== idx) })}
                className="text-rose-500 p-2"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <textarea
              rows={2}
              placeholder="Answer"
              value={faq.answer}
              onChange={(e) => {
                const next = [...form.faqs];
                next[idx] = { ...faq, answer: e.target.value };
                setForm({ ...form, faqs: next });
              }}
              className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm"
            />
          </div>
        ))}
      </div>
    </form>
  );
}
