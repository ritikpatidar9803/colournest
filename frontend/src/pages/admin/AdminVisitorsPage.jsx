import { useEffect, useState } from 'react';
import { Globe, Smartphone, Monitor, Eye, Search, Download, MapPin } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { usePageMeta } from '../../utils/seo';
import { exportToExcelCsv } from '../../utils/exportExcel';

export default function AdminVisitorsPage() {
  const { showToast } = useCart();
  const [data, setData] = useState({ summary: {}, topPages: [], visitors: [] });
  const [search, setSearch] = useState('');
  const [device, setDevice] = useState('all');
  const [loading, setLoading] = useState(true);

  usePageMeta({ title: 'Website Visitors | Admin | ColourNest.in' });

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (device !== 'all') params.set('device', device);

      api
        .get(`/admin/visitors?${params.toString()}`)
        .then((res) => setData(res.data))
        .catch(() => showToast('Failed to load visitor analytics', 'error'))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [search, device]);

  const { summary = {}, topPages = [], visitors = [] } = data;

  const handleExportExcel = () => {
    if (visitors.length === 0) {
      showToast('No visitor records to export', 'error');
      return;
    }
    const headers = [
      'Visitor ID',
      'Device',
      'Browser',
      'OS',
      'City',
      'Region',
      'Country',
      'IP Address',
      'Referrer',
      'Landing Page',
      'Last Page',
      'Page Views',
      'Last Visited',
    ];
    const rows = visitors.map((v) => [
      v.visitorId,
      v.device,
      v.browser,
      v.os,
      v.city || '',
      v.region || '',
      v.country || '',
      v.ip || '',
      v.referrer || 'Direct',
      v.landingPage || '/',
      v.lastPage || '/',
      v.pageViews || 1,
      new Date(v.lastVisitedAt).toLocaleString('en-IN'),
    ]);
    exportToExcelCsv(`colournest-visitors-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    showToast(`Exported ${visitors.length} visitor records for Excel!`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-brand-navy">Website Visitors</h2>
          <p className="text-sm text-gray-500">Live traffic overview, devices, locations, and top pages.</p>
        </div>
        <button onClick={handleExportExcel} className="btn-secondary py-2 px-4 text-xs sm:text-sm">
          <Download className="h-4 w-4 text-brand-purple" /> Export Excel
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-soft p-5 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-purpleLight text-brand-purple">
            <Globe className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase text-gray-400">Unique Visitors</div>
            <div className="mt-0.5 font-display text-2xl font-bold text-brand-navy">
              {summary.totalVisitors || 0}
            </div>
          </div>
        </div>

        <div className="card-soft p-5 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Eye className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase text-gray-400">Today’s Visitors</div>
            <div className="mt-0.5 font-display text-2xl font-bold text-brand-navy">
              {summary.todayVisitors || 0}
            </div>
          </div>
        </div>

        <div className="card-soft p-5 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-pinkLight text-pink-600">
            <Smartphone className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase text-gray-400">Mobile Visitors</div>
            <div className="mt-0.5 font-display text-2xl font-bold text-brand-navy">
              {summary.mobileCount || 0}
            </div>
          </div>
        </div>

        <div className="card-soft p-5 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-yellowLight text-amber-700">
            <Monitor className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase text-gray-400">Total Page Views</div>
            <div className="mt-0.5 font-display text-2xl font-bold text-brand-navy">
              {summary.totalPageViews || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Top Pages & Filters */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-soft p-5">
          <h3 className="font-display text-base font-bold text-brand-navy mb-3">Top Visited Pages</h3>
          {topPages.length === 0 ? (
            <p className="text-xs text-gray-500">No visitor data yet.</p>
          ) : (
            <div className="space-y-2.5">
              {topPages.map((tp) => (
                <div key={tp.page} className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="truncate font-mono text-gray-700 pr-2">{tp.page}</span>
                  <span className="rounded-full bg-brand-purpleLight px-2.5 py-0.5 text-xs font-bold text-brand-purple shrink-0">
                    {tp.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 card-soft p-5 flex flex-col justify-between gap-4">
          <h3 className="font-display text-base font-bold text-brand-navy">Filter Visitors</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search city, country, IP, page..."
                className="w-full rounded-xl border border-purple-200 pl-10 pr-3 py-2.5 text-sm"
              />
            </div>
            <select
              value={device}
              onChange={(e) => setDevice(e.target.value)}
              className="rounded-xl border border-purple-200 px-3 py-2.5 text-sm"
            >
              <option value="all">All Devices</option>
              <option value="Mobile">Mobile</option>
              <option value="Desktop">Desktop</option>
              <option value="Tablet">Tablet</option>
            </select>
          </div>
        </div>
      </div>

      {/* Visitors Table */}
      {loading ? (
        <div className="h-44 animate-pulse rounded-3xl bg-white" />
      ) : (
        <div className="card-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-purple-50/70 text-xs uppercase text-gray-500">
                <tr>
                  <th className="p-4">Device &amp; Browser</th>
                  <th className="p-4">Location / IP</th>
                  <th className="p-4">Last Page</th>
                  <th className="p-4">Source</th>
                  <th className="p-4">Views</th>
                  <th className="p-4">Last Seen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {visitors.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-gray-500">
                      No visitors recorded yet.
                    </td>
                  </tr>
                ) : (
                  visitors.map((v) => {
                    const loc = [v.city, v.region, v.country].filter(Boolean).join(', ');
                    return (
                      <tr key={v._id} className="hover:bg-purple-50/20">
                        <td className="p-4">
                          <div className="font-bold text-brand-navy">{v.device}</div>
                          <div className="text-xs text-gray-500">
                            {v.browser} &bull; {v.os}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1 font-medium text-brand-navy">
                            <MapPin className="h-3.5 w-3.5 text-brand-purple shrink-0" />
                            <span>{loc || 'Local / Unknown'}</span>
                          </div>
                          <div className="text-xs font-mono text-gray-400">{v.ip || '—'}</div>
                        </td>
                        <td className="p-4 font-mono text-xs text-brand-purple">{v.lastPage}</td>
                        <td className="p-4 text-xs text-gray-600">{v.referrer || 'Direct'}</td>
                        <td className="p-4 font-bold">{v.pageViews}</td>
                        <td className="p-4 text-xs text-gray-500">
                          {new Date(v.lastVisitedAt).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
