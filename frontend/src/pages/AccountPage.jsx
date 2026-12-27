import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, ShoppingBag, User, LogOut, FileText, ExternalLink } from 'lucide-react';
import api, { getDownloadFileUrl, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { usePageMeta } from '../utils/seo';

export default function AccountPage() {
  const { user, setUser, logout } = useAuth();
  const { showToast } = useCart();
  const navigate = useNavigate();

  const [tab, setTab] = useState('downloads');
  const [downloads, setDownloads] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [savingProfile, setSavingProfile] = useState(false);

  usePageMeta({ title: 'My Account & Downloads | ColourNest.in' });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [dlRes, ordRes] = await Promise.all([api.get('/downloads/my-downloads'), api.get('/orders/my-orders')]);
        setDownloads(dlRes.data.downloads || []);
        setOrders(ordRes.data.orders || []);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', profile);
      setUser(data.user);
      showToast('Profile updated!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-purple-100">
        <div>
          <h1 className="heading-page">Hello, {user?.name}!</h1>
          <p className="text-sm text-gray-600">{user?.email}</p>
        </div>
        <button onClick={handleLogout} className="btn-secondary text-rose-600 border-rose-200 hover:bg-rose-50 w-fit">
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: 'downloads', label: 'My Downloads', icon: Download },
          { id: 'orders', label: 'My Orders', icon: ShoppingBag },
          { id: 'profile', label: 'Account Details', icon: User },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                tab === t.id
                  ? 'bg-brand-purple text-white shadow-soft'
                  : 'bg-white border border-purple-100 text-gray-600 hover:bg-brand-purpleLight/40'
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {tab === 'downloads' && (
          <div>
            {loading ? (
              <div className="h-40 animate-pulse rounded-3xl bg-purple-100/50" />
            ) : downloads.length === 0 ? (
              <div className="card-soft p-10 text-center">
                <FileText className="mx-auto h-10 w-10 text-brand-purple/60" />
                <h2 className="mt-3 font-display text-xl font-bold">No purchased e-books yet</h2>
                <p className="mt-1 text-sm text-gray-600">
                  Your purchased PDFs will appear here for unlimited re-downloads.
                </p>
                <Link to="/shop" className="btn-primary mt-5">
                  Browse E-Books
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {downloads.map((item, idx) => (
                  <div key={`${item.orderId}-${item.productId}-${idx}`} className="card-soft p-4 flex items-center gap-4">
                    <img
                      src={resolveAssetUrl(item.coverImage)}
                      alt={item.title}
                      className="h-24 w-20 rounded-2xl object-cover bg-purple-50 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-display text-base font-bold text-brand-navy truncate">{item.title}</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        Order #{item.orderNumber} &bull; Downloaded {item.downloadCount}x
                      </div>
                      <a
                        href={getDownloadFileUrl(item.downloadToken, item.slug || item.title)}
                        download={`${(item.slug || 'colournest-ebook').replace(/[^a-zA-Z0-9._-]+/g, '-')}.pdf`}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-purple px-4 py-2 text-xs font-bold text-white hover:bg-brand-purpleDark"
                      >
                        <Download className="h-3.5 w-3.5" /> Download PDF
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="card-soft p-10 text-center text-gray-600">No orders placed yet.</div>
            ) : (
              orders.map((ord) => (
                <div key={ord._id} className="card-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-display text-lg font-bold text-brand-navy">#{ord.orderNumber}</span>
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
                    </div>
                    <div className="mt-1 text-xs text-gray-500">
                      {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      &bull; {ord.products.length} E-Book(s) &bull; Total: <strong>₹{ord.totalAmount}</strong>
                    </div>
                  </div>
                  {ord.paymentStatus === 'paid' && (
                    <Link to={`/order-success/${ord._id}`} className="btn-secondary text-xs py-2 px-4">
                      View &amp; Download <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="card-soft max-w-lg p-6 space-y-4">
            <h2 className="font-display text-xl font-bold">Account Details</h2>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full rounded-2xl border border-purple-200 px-4 py-2.5 text-sm focus:border-brand-purple focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Email</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Phone</label>
              <input
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full rounded-2xl border border-purple-200 px-4 py-2.5 text-sm focus:border-brand-purple focus:outline-none"
              />
            </div>
            <button type="submit" disabled={savingProfile} className="btn-primary">
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
