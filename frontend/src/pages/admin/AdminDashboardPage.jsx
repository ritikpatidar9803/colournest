import { useEffect, useState } from 'react';
import { IndianRupee, ShoppingBag, BookOpen, Users, TrendingUp, Sparkles, Globe } from 'lucide-react';
import api from '../../services/api';
import { usePageMeta } from '../../utils/seo';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  usePageMeta({ title: 'Admin Overview | ColourNest.in' });

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setStats(res.data.stats))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-3xl bg-white" />;
  }

  if (!stats) {
    return <div className="card-soft p-8 text-center text-gray-600">Unable to load dashboard stats.</div>;
  }

  const maxRev = Math.max(1, ...(stats.monthlyRevenue || []).map((m) => m.revenue));

  const cards = [
    { label: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString('en-IN')}`, icon: IndianRupee, color: 'bg-brand-purpleLight text-brand-purple' },
    { label: "Today's Revenue", value: `₹${stats.todayRevenue.toLocaleString('en-IN')}`, icon: TrendingUp, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Orders', value: stats.totalOrders, icon: ShoppingBag, color: 'bg-brand-yellowLight text-amber-700' },
    { label: "Today's Orders", value: stats.todayOrders, icon: ShoppingBag, color: 'bg-sky-50 text-sky-600' },
    { label: 'Total E-Books', value: stats.totalProducts, icon: BookOpen, color: 'bg-brand-pinkLight text-pink-600' },
    { label: 'Total Customers', value: stats.totalCustomers, icon: Users, color: 'bg-indigo-50 text-indigo-600' },
    {
      label: 'Website Visitors',
      value: `${stats.totalVisitors || 0} (${stats.todayVisitors || 0} today)`,
      icon: Globe,
      color: 'bg-teal-50 text-teal-600',
    },
  ];

  return (
    <div className="space-y-8">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="card-soft p-5 flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${c.color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase text-gray-400">{c.label}</div>
                <div className="mt-0.5 font-display text-2xl font-bold text-brand-navy">{c.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Chart & Bestsellers */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 card-soft p-6">
          <h2 className="font-display text-lg font-bold text-brand-navy">Monthly Revenue (Last 6 Months)</h2>
          <div className="mt-6 flex items-end justify-between gap-3 h-52 pt-4">
            {stats.monthlyRevenue.map((m) => {
              const heightPct = Math.max(8, Math.round((m.revenue / maxRev) * 100));
              return (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-xs font-bold text-brand-navy">₹{m.revenue}</span>
                  <div className="w-full max-w-[48px] rounded-t-xl bg-gradient-to-t from-brand-purple to-brand-pink transition-all" style={{ height: `${heightPct}%` }} />
                  <span className="text-[11px] font-semibold text-gray-500">{m.month}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-soft p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-navy">
            <Sparkles className="h-5 w-5 text-brand-purple" /> Bestselling E-Books
          </h2>
          <div className="mt-4 space-y-3">
            {stats.bestsellers.map((p) => (
              <div key={p._id} className="flex items-center justify-between text-sm border-b border-purple-50 pb-2.5 last:border-none">
                <div className="min-w-0 pr-2">
                  <div className="truncate font-bold text-brand-navy">{p.title}</div>
                  <div className="text-xs text-gray-500">Ages {p.ageGroup} &bull; ₹{p.effectivePrice}</div>
                </div>
                <span className="rounded-full bg-brand-purpleLight px-2.5 py-1 text-xs font-bold text-brand-purple shrink-0">
                  {p.salesCount} sold
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="card-soft p-6">
        <h2 className="font-display text-lg font-bold text-brand-navy mb-4">Recent Orders</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-purple-100 text-xs uppercase text-gray-400">
                <th className="pb-3 pr-4">Order #</th>
                <th className="pb-3 pr-4">Customer</th>
                <th className="pb-3 pr-4">Amount</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {stats.recentOrders.map((ord) => (
                <tr key={ord._id}>
                  <td className="py-3 pr-4 font-bold text-brand-navy">{ord.orderNumber}</td>
                  <td className="py-3 pr-4">
                    <div className="font-semibold">{ord.customerName}</div>
                    <div className="text-xs text-gray-500">{ord.customerEmail}</div>
                  </td>
                  <td className="py-3 pr-4 font-bold">₹{ord.totalAmount}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                        ord.paymentStatus === 'paid'
                          ? 'bg-emerald-100 text-emerald-700'
                          : ord.paymentStatus === 'refunded'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {ord.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-gray-500">
                    {new Date(ord.createdAt).toLocaleDateString('en-IN')}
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
