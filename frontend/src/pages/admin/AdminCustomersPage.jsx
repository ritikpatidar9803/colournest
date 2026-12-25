import { useEffect, useState } from 'react';
import { Search, Download } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { usePageMeta } from '../../utils/seo';
import { exportToExcelCsv } from '../../utils/exportExcel';

export default function AdminCustomersPage() {
  const { showToast } = useCart();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  usePageMeta({ title: 'Customers | Admin | ColourNest.in' });

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      api
        .get(`/admin/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`)
        .then((res) => setCustomers(res.data.customers || []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  const handleExportExcel = () => {
    if (customers.length === 0) {
      showToast('No customers to export', 'error');
      return;
    }
    const headers = ['Customer Name', 'Email', 'Mobile', 'Paid Orders', 'Total Spent (INR)', 'Joined Date'];
    const rows = customers.map((c) => [
      c.name,
      c.email,
      c.phone || '',
      c.orderCount,
      c.totalSpent,
      new Date(c.createdAt).toLocaleDateString('en-IN'),
    ]);
    exportToExcelCsv(`colournest-customers-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    showToast(`Exported ${customers.length} customers for Excel!`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-brand-navy">Registered Customers</h2>
          <p className="text-sm text-gray-500">View customer profiles, order counts, and lifetime spending.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className="w-full rounded-full border border-purple-200 bg-white pl-10 pr-4 py-2 text-sm"
            />
          </div>
          <button onClick={handleExportExcel} className="btn-secondary py-2 px-4 text-xs sm:text-sm shrink-0">
            <Download className="h-4 w-4 text-brand-purple" /> Export Excel
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-44 animate-pulse rounded-3xl bg-white" />
      ) : (
        <div className="card-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-purple-50/70 text-xs uppercase text-gray-500">
                <tr>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Paid Orders</th>
                  <th className="p-4">Total Spent</th>
                  <th className="p-4">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {customers.map((c) => (
                  <tr key={c._id}>
                    <td className="p-4">
                      <div className="font-bold text-brand-navy">{c.name}</div>
                      <div className="text-xs text-gray-500">{c.email}</div>
                    </td>
                    <td className="p-4 text-gray-600">{c.phone || '—'}</td>
                    <td className="p-4 font-semibold">{c.orderCount}</td>
                    <td className="p-4 font-bold text-brand-purple">₹{c.totalSpent}</td>
                    <td className="p-4 text-xs text-gray-500">{new Date(c.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
