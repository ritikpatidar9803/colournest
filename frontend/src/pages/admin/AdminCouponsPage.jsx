import { useEffect, useState } from 'react';
import { Plus, Trash2, Power } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { usePageMeta } from '../../utils/seo';

export default function AdminCouponsPage() {
  const { showToast } = useCart();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({
    code: '',
    discountType: 'percentage',
    discountValue: 15,
    minOrderValue: 0,
    expiryDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
    usageLimit: 100,
  });

  usePageMeta({ title: 'Coupons | Admin | ColourNest.in' });

  const loadCoupons = async () => {
    try {
      const { data } = await api.get('/coupons');
      setCoupons(data.coupons || []);
    } catch {
      showToast('Failed to load coupons', 'error');
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/coupons', form);
      showToast('Coupon created!');
      setForm({ ...form, code: '' });
      loadCoupons();
    } catch (err) {
      showToast(err.response?.data?.message || 'Error creating coupon', 'error');
    }
  };

  const toggleActive = async (c) => {
    try {
      await api.put(`/coupons/${c._id}`, { isActive: !c.isActive });
      showToast(`Coupon ${c.isActive ? 'deactivated' : 'activated'}`);
      loadCoupons();
    } catch {
      showToast('Update failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/coupons/${id}`);
      showToast('Coupon deleted');
      loadCoupons();
    } catch {
      showToast('Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-brand-navy">Coupon Management</h2>
        <p className="text-sm text-gray-500">Create percentage or fixed INR discount codes for parents.</p>
      </div>

      {/* Create Coupon Form */}
      <form onSubmit={handleCreate} className="card-soft p-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-6 items-end">
        <div>
          <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Code *</label>
          <input
            type="text"
            required
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            placeholder="FESTIVE25"
            className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm uppercase"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Type</label>
          <select
            value={form.discountType}
            onChange={(e) => setForm({ ...form, discountType: e.target.value })}
            className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed (₹)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Value *</label>
          <input
            type="number"
            required
            min="1"
            value={form.discountValue}
            onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
            className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Min Order (₹)</label>
          <input
            type="number"
            min="0"
            value={form.minOrderValue}
            onChange={(e) => setForm({ ...form, minOrderValue: e.target.value })}
            className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Expiry Date</label>
          <input
            type="date"
            required
            value={form.expiryDate}
            onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
            className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="btn-primary py-2.5">
          <Plus className="h-4 w-4" /> Create
        </button>
      </form>

      {/* Coupons List */}
      <div className="card-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-purple-50/70 text-xs uppercase text-gray-500">
              <tr>
                <th className="p-4">Code</th>
                <th className="p-4">Discount</th>
                <th className="p-4">Min Order</th>
                <th className="p-4">Usage</th>
                <th className="p-4">Expires</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {coupons.map((c) => (
                <tr key={c._id}>
                  <td className="p-4 font-extrabold text-brand-purple">{c.code}</td>
                  <td className="p-4 font-semibold">
                    {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
                  </td>
                  <td className="p-4">₹{c.minOrderValue}</td>
                  <td className="p-4">
                    {c.usedCount} / {c.usageLimit}
                  </td>
                  <td className="p-4 text-xs text-gray-500">{new Date(c.expiryDate).toLocaleDateString('en-IN')}</td>
                  <td className="p-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        c.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button onClick={() => toggleActive(c)} className="rounded-xl p-2 text-brand-purple hover:bg-purple-50" title="Toggle Active">
                      <Power className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(c._id)} className="rounded-xl p-2 text-rose-600 hover:bg-rose-50" title="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
