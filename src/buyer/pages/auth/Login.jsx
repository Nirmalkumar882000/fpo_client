import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, ArrowRight, UserCheck, ShieldCheck } from 'lucide-react';
import { useBuyerAuth } from '../../context/AuthContext';

export const Login = () => {
  const { login } = useBuyerAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('buyer@velaanbay.com');
  const [password, setPassword] = useState('Buyer@123');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const res = login(email, password);
    if (res.success) {
      navigate('/buyer/shop');
    } else {
      setError(res.error);
    }
  };

  const handle1ClickLogin = () => {
    setEmail('buyer@velaanbay.com');
    setPassword('Buyer@123');
    const res = login('buyer@velaanbay.com', 'Buyer@123');
    if (res.success) {
      navigate('/buyer/shop');
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <span className="text-4xl">🌾</span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Buyer Marketplace Sign In</h1>
          <p className="text-xs text-slate-500">
            Log in to order GI certified palmyra, tender coconut, spices, and heritage millets.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-xl shadow-sm transition flex items-center justify-center space-x-2"
          >
            <span>Sign In</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 space-y-3">
          <button
            type="button"
            onClick={handle1ClickLogin}
            className="w-full py-2 px-3 border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2"
          >
            <UserCheck size={15} />
            <span>1-Click Demo Buyer Login (buyer@velaanbay.com)</span>
          </button>

          <p className="text-center text-xs text-slate-500">
            Don't have an account?{' '}
            <Link to="/buyer/register" className="font-bold text-emerald-700 hover:underline">
              Create Buyer Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
