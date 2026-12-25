import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { usePageMeta } from '../utils/seo';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);

  usePageMeta({ title: 'Create Account | ColourNest.in' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      showToast('Account created! Welcome to ColourNest.');
      navigate('/account');
    } catch (err) {
      showToast(err.response?.data?.message || 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="card-soft p-8">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-brand-navy">Create Account</h1>
          <p className="mt-1 text-sm text-gray-600">Keep all your kids’ printable e-books in one safe place.</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Priya Sharma"
              className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">Phone (Optional)</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">Password (Min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-base">
            <UserPlus className="h-4 w-4" /> {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand-purple hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
