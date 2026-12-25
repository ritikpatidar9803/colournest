import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { usePageMeta } from '../utils/seo';

export default function ForgotPasswordPage() {
  const { showToast } = useCart();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState('');
  const [loading, setLoading] = useState(false);

  usePageMeta({ title: 'Forgot Password | ColourNest.in' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSent(true);
      if (data.devResetToken) setDevToken(data.devResetToken);
      showToast(data.message);
    } catch (err) {
      showToast(err.response?.data?.message || 'Error sending reset link', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="card-soft p-8">
        <h1 className="font-display text-2xl font-bold text-brand-navy text-center">Forgot Password?</h1>
        <p className="mt-1 text-sm text-gray-600 text-center">
          Enter your registered email and we’ll send you a reset link.
        </p>

        {sent ? (
          <div className="mt-6 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800 text-center space-y-2">
            <p className="font-semibold">Check your inbox! A password reset link has been sent if the account exists.</p>
            {devToken && (
              <Link to={`/reset-password/${devToken}`} className="inline-block font-bold text-brand-purple underline">
                Dev Mode: Click here to reset password
              </Link>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
            />
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div className="mt-5 text-center">
          <Link to="/login" className="text-sm font-bold text-brand-purple hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
