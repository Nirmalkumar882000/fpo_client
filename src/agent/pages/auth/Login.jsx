import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@velaanbay.com');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState('');

  const demoAccounts = [
    { role: 'FPO Admin', email: 'admin@velaanbay.com', pass: 'Admin@123', desc: 'Full FPO operations, pricing & admin controls' },
    { role: 'Super Admin', email: 'superadmin@velaanbay.com', pass: 'Admin@123', desc: 'Board level oversight & master configuration' },
    { role: 'Sales Lead', email: 'sales@velaanbay.com', pass: 'Sales@123', desc: 'Order approvals, catalogue & buyer dispatch' },
    { role: 'QC Staff', email: 'qc@velaanbay.com', pass: 'Qc@123', desc: 'Field QC inspections & quality verification' },
    { role: 'Accounts Staff', email: 'accounts@velaanbay.com', pass: 'Accounts@123', desc: 'UPI verification, invoices & supplier settlement' },
    { role: 'Field Staff', email: 'field@velaanbay.com', pass: 'Field@123', desc: 'Farm pickup, transport & delivery tracking' }
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const res = login(email, password);
    if (res.success) {
      navigate('/agent/dashboard');
    } else {
      setError(res.error);
    }
  };

  const handleSelectDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    const res = login(acc.email, acc.pass);
    if (res.success) {
      navigate('/agent/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        {/* Left Brand Panel */}
        <div className="bg-emerald-950 p-8 md:p-12 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-emerald-800/30 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-emerald-600/20 rounded-full blur-3xl pointer-events-none" />

          <div>
            <div className="flex items-center space-x-3 mb-6">
              <span className="text-4xl">🌾</span>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">Velaan Bay</h1>
                <p className="text-xs uppercase font-semibold text-emerald-400 tracking-widest">
                  FPO Agent Portal
                </p>
              </div>
            </div>

            <h2 className="text-xl md:text-2xl font-bold leading-tight mt-6">
              Empowering Agricultural Farmer Producer Collectives
            </h2>
            <p className="text-slate-300 text-sm mt-3 leading-relaxed">
              Complete ERP & trading management based on the 25-flow FPO Detailed Process Map. Manage Scenario A (Commission) & Scenario B (Procurement) with verified QC and stock integrity.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-emerald-900/80 text-xs text-emerald-300/80 flex flex-wrap items-center justify-between gap-2">
            <span>Enterprise B2B Architecture</span>
            <span className="font-mono bg-emerald-900/60 px-2 py-0.5 rounded text-emerald-300">v1.0 (Nov 2026)</span>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="p-8 md:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-bold text-slate-800">Sign In to Agent Portal</h3>
                <p className="text-xs text-slate-500 mt-0.5">Use your staff credentials or select a demo role below</p>
              </div>
              <ShieldCheck className="text-emerald-600" size={24} />
            </div>

            {error && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition"
                  placeholder="admin@velaanbay.com"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm shadow-md shadow-emerald-800/20 transition flex items-center justify-center space-x-2"
              >
                <span>Access Dashboard</span>
                <ArrowRight size={16} />
              </button>
            </form>

            {/* Quick 1-Click Demo Profiles */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2.5">
                Quick 1-Click Demo Role Logins:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {demoAccounts.slice(0, 4).map((acc, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectDemo(acc)}
                    className="p-2 border border-slate-200 rounded-xl hover:border-emerald-500 hover:bg-emerald-50 text-left transition group"
                  >
                    <div className="flex items-center space-x-1.5">
                      <UserCheck size={13} className="text-emerald-600 group-hover:scale-110 transition-transform" />
                      <span className="text-xs font-bold text-slate-700 group-hover:text-emerald-900">{acc.role}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 truncate">{acc.email}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 text-center text-[11px] text-slate-400">
            LocalStorage Simulated Authentication • No Backend Server Required
          </div>
        </div>
      </div>
    </div>
  );
};
