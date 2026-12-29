import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Upload, Eye, EyeOff, ImageDown } from 'lucide-react';
import api, { resolveAssetUrl } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { usePageMeta } from '../../utils/seo';
import { generateProductPinterestPin } from '../../utils/pinterestPinGenerator';

const CATEGORIES = [
  'Colouring Books',
  'Activity Books',
  'Tracing Worksheets',
];

const EMPTY_FORM = {
  title: '',
  description: '',
  price: '',
  discountPrice: '',
  ageGroup: '3-4',
  category: 'Colouring Books',
  pageCount: 30,
  learningBenefits: '',
  whatsIncluded: '',
  featured: false,
  bestseller: false,
  published: true,
  isCombo: false,
  comboProducts: [],
  freeSamplePageCount: 12,
};

export default function AdminProductsPage() {
  const { showToast } = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [coverFile, setCoverFile] = useState(null);
  const [previewFiles, setPreviewFiles] = useState([]);
  const [pdfFile, setPdfFile] = useState(null);
  const [freeSampleFile, setFreeSampleFile] = useState(null);
  const [saving, setSaving] = useState(false);

  usePageMeta({ title: 'Manage E-Books | Admin | ColourNest.in' });

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products/admin/all');
      setProducts(data.products || []);
    } catch {
      showToast('Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setCoverFile(null);
    setPreviewFiles([]);
    setPdfFile(null);
    setFreeSampleFile(null);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      title: p.title,
      description: p.description,
      price: p.price,
      discountPrice: p.discountPrice ?? '',
      ageGroup: p.ageGroup,
      category: p.category,
      pageCount: p.pageCount,
      learningBenefits: (p.learningBenefits || []).join('\n'),
      whatsIncluded: (p.whatsIncluded || []).join('\n'),
      featured: p.featured,
      bestseller: p.bestseller,
      published: p.published,
      isCombo: Boolean(p.isCombo),
      comboProducts: Array.isArray(p.comboProducts) ? p.comboProducts.map((c) => (typeof c === 'object' ? c._id : c)) : [],
      freeSamplePageCount: p.freeSamplePdf?.pageCount ?? 12,
    });
    setCoverFile(null);
    setPreviewFiles([]);
    setPdfFile(null);
    setFreeSampleFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'learningBenefits' || k === 'whatsIncluded') {
          fd.append(k, JSON.stringify(String(v).split(/\r?\n/).map((s) => s.trim()).filter(Boolean)));
        } else if (k === 'comboProducts') {
          fd.append(k, JSON.stringify(Array.isArray(v) ? v : []));
        } else {
          fd.append(k, v);
        }
      });
      if (coverFile) fd.append('coverImage', coverFile);
      if (previewFiles.length) previewFiles.forEach((f) => fd.append('previewImages', f));
      if (pdfFile) fd.append('pdfFile', pdfFile);
      if (freeSampleFile) fd.append('freeSampleFile', freeSampleFile);

      if (editingId) {
        await api.put(`/products/${editingId}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        showToast('E-book updated!');
      } else {
        await api.post('/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        showToast('E-book created!');
      }
      setModalOpen(false);
      loadProducts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (p) => {
    try {
      await api.put(`/products/${p._id}`, { published: !p.published });
      showToast(p.published ? 'Product unpublished' : 'Product published');
      loadProducts();
    } catch {
      showToast('Failed to update status', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this e-book permanently?')) return;
    try {
      await api.delete(`/products/${id}`);
      showToast('E-book deleted');
      loadProducts();
    } catch {
      showToast('Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-brand-navy">E-Books Catalog</h2>
          <p className="text-sm text-gray-500">Add, edit, upload PDFs, and manage visibility.</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> Add New E-Book
        </button>
      </div>

      {loading ? (
        <div className="h-52 animate-pulse rounded-3xl bg-white" />
      ) : (
        <div className="card-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-purple-50/70 text-xs uppercase text-gray-500">
                <tr>
                  <th className="p-4">E-Book</th>
                  <th className="p-4">Age / Category</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Pages</th>
                  <th className="p-4">Sample Views</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {products.map((p) => (
                  <tr key={p._id} className="hover:bg-purple-50/20">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveAssetUrl(p.coverImage)}
                          alt={p.title}
                          className="h-14 w-11 rounded-lg object-cover bg-purple-50 shrink-0"
                        />
                        <div>
                          <div className="font-bold text-brand-navy">{p.title}</div>
                          <div className="text-xs text-gray-400">
                            {p.bestseller && '⭐ Bestseller '} {p.featured && '✨ Featured'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold">Ages {p.ageGroup}</div>
                      <div className="text-xs text-gray-500">{p.category}</div>
                    </td>
                    <td className="p-4">
                      <span className="font-bold">₹{p.effectivePrice}</span>
                      {p.discountPrice < p.price && (
                        <span className="ml-1.5 text-xs text-gray-400 line-through">₹{p.price}</span>
                      )}
                    </td>
                    <td className="p-4">{p.pageCount}</td>
                    <td className="p-4">
                      {p.freeSamplePdf?.url ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                          <Eye className="h-3 w-3" /> {p.freeSamplePdf.viewCount || 0}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => handleTogglePublish(p)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                          p.published ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {p.published ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        {p.published ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="p-4 text-right space-x-1">
                      <button
                        onClick={async () => {
                          await generateProductPinterestPin(p);
                          showToast('Downloaded 1000×1500 Pinterest Pin!');
                        }}
                        className="rounded-xl p-2 text-pink-600 hover:bg-pink-50"
                        title="Download 1000×1500 Pinterest Pin"
                      >
                        <ImageDown className="h-4 w-4" />
                      </button>
                      <button onClick={() => openEdit(p)} className="rounded-xl p-2 text-brand-purple hover:bg-purple-50" title="Edit">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDelete(p._id)} className="rounded-xl p-2 text-rose-600 hover:bg-rose-50" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-purple-100 pb-4">
              <h3 className="font-display text-xl font-bold text-brand-navy">
                {editingId ? 'Edit E-Book' : 'Add New Printable E-Book'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="rounded-full p-1.5 hover:bg-purple-50">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-2xl border border-purple-200 px-4 py-2.5 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-2xl border border-purple-200 px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Discount Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.discountPrice}
                    onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                    className="w-full rounded-2xl border border-purple-200 px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Page Count *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.pageCount}
                    onChange={(e) => setForm({ ...form, pageCount: e.target.value })}
                    className="w-full rounded-2xl border border-purple-200 px-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Age Group</label>
                  <select
                    value={form.ageGroup}
                    onChange={(e) => setForm({ ...form, ageGroup: e.target.value })}
                    className="w-full rounded-2xl border border-purple-200 px-4 py-2.5 text-sm"
                  >
                    <option value="2-3">Ages 2–3</option>
                    <option value="3-4">Ages 3–4</option>
                    <option value="4-5">Ages 4–5</option>
                    <option value="5-6">Ages 5–6</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-2xl border border-purple-200 px-4 py-2.5 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-2xl border border-purple-200 px-4 py-2.5 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Learning Benefits (1 per line)</label>
                  <textarea
                    rows={3}
                    value={form.learningBenefits}
                    onChange={(e) => setForm({ ...form, learningBenefits: e.target.value })}
                    className="w-full rounded-2xl border border-purple-200 px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-500 mb-1">What’s Included (1 per line)</label>
                  <textarea
                    rows={3}
                    value={form.whatsIncluded}
                    onChange={(e) => setForm({ ...form, whatsIncluded: e.target.value })}
                    className="w-full rounded-2xl border border-purple-200 px-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              {/* File Uploads */}
              <div className="grid gap-4 sm:grid-cols-3 rounded-2xl bg-purple-50/50 p-4">
                <div>
                  <label className="block text-xs font-bold text-brand-navy mb-1">
                    <Upload className="inline h-3.5 w-3.5 mr-1" /> Cover Image {editingId ? '(Optional)' : '*'}
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    required={!editingId}
                    onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                    className="text-xs w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-brand-navy mb-1">
                    <Upload className="inline h-3.5 w-3.5 mr-1" /> Preview Images (Max 8)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => setPreviewFiles(Array.from(e.target.files || []).slice(0, 8))}
                    className="text-xs w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-brand-navy mb-1">
                    <Upload className="inline h-3.5 w-3.5 mr-1" /> Printable PDF {editingId || form.isCombo ? '(Optional)' : '*'}
                  </label>
                  <input
                    type="file"
                    accept="application/pdf"
                    required={!editingId && !form.isCombo}
                    onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                    className="text-xs w-full"
                  />
                </div>
              </div>

              {/* Free Sample PDF */}
              <div className="grid gap-4 sm:grid-cols-2 rounded-2xl bg-amber-50/60 border border-amber-100 p-4">
                <div>
                  <label className="block text-xs font-bold text-brand-navy mb-1">
                    <Upload className="inline h-3.5 w-3.5 mr-1" /> Free Sample PDF (Optional)
                  </label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setFreeSampleFile(e.target.files?.[0] || null)}
                    className="text-xs w-full"
                  />
                  <p className="mt-1 text-[11px] text-gray-500">
                    Shown as &ldquo;See a free sample&rdquo; on the product page.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-brand-navy mb-1">
                    Free Sample Pages
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.freeSamplePageCount}
                    onChange={(e) => setForm({ ...form, freeSamplePageCount: e.target.value })}
                    className="input-premium"
                    placeholder="12"
                  />
                </div>
              </div>

              {/* Combo / Bundle Configuration */}
              <div className="rounded-2xl bg-pink-50/50 border border-pink-100 p-4 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer text-sm font-bold text-brand-navy">
                  <input
                    type="checkbox"
                    checked={form.isCombo}
                    onChange={(e) => setForm({ ...form, isCombo: e.target.checked })}
                    className="accent-brand-purple"
                  />
                  Combo Pack (Bundle multiple e-books together)
                </label>

                {form.isCombo && (
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-2">
                      Select e-books included in this combo ({form.comboProducts.length} selected):
                    </p>
                    <div className="max-h-40 overflow-y-auto space-y-1.5 rounded-xl bg-white p-3 border border-pink-100">
                      {products
                        .filter((p) => !p.isCombo && p._id !== editingId)
                        .map((p) => {
                          const checked = form.comboProducts.includes(p._id);
                          return (
                            <label key={p._id} className="flex items-center gap-2.5 text-xs font-semibold text-brand-navy cursor-pointer py-0.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [...form.comboProducts, p._id]
                                    : form.comboProducts.filter((id) => id !== p._id);
                                  setForm({ ...form, comboProducts: next });
                                }}
                                className="accent-brand-purple"
                              />
                              <span className="truncate flex-1">{p.title}</span>
                              <span className="text-gray-400 shrink-0">₹{p.discountPrice ?? p.price}</span>
                            </label>
                          );
                        })}
                      {products.filter((p) => !p.isCombo && p._id !== editingId).length === 0 && (
                        <p className="text-xs text-gray-400">No individual e-books available yet.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-5 pt-2 text-sm font-semibold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="accent-brand-purple"
                  />
                  Featured
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.bestseller}
                    onChange={(e) => setForm({ ...form, bestseller: e.target.checked })}
                    className="accent-brand-purple"
                  />
                  Bestseller
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm({ ...form, published: e.target.checked })}
                    className="accent-brand-purple"
                  />
                  Published
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-purple-100">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editingId ? 'Update E-Book' : 'Create E-Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
