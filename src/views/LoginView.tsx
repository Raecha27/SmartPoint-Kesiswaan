import React, { useState } from 'react';
import { User } from '../types';
import { api } from '../lib/api';
import { ShieldCheck, Lock, User as UserIcon, LogIn, AlertCircle } from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
  addToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess, addToast }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!username.trim()) {
      setErrorMessage('Username Wajib Diisi');
      return;
    }

    if (!password.trim()) {
      setErrorMessage('Password Wajib Diisi');
      return;
    }

    setLoading(true);

    try {
      const res = await api.login(username.trim(), password);

      if (res.success && res.data?.user) {
        addToast('success', `Selamat datang kembali, ${res.data.user.nama}`);
        onLoginSuccess(res.data.user);
      } else {
        const msg = res.message || 'Login gagal. Periksa username dan password Anda.';
        setErrorMessage(msg);
        addToast('error', msg);
      }
    } catch (err: any) {
      const msg = err?.message || 'Terjadi kesalahan koneksi ke Supabase.';
      setErrorMessage(msg);
      addToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-8 text-white text-center relative">
          <div className="mx-auto w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-inner mb-4 border border-white/20">
            <ShieldCheck className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-2xl font-black uppercase tracking-tight">Smart Point Siswa</h1>
          <p className="text-xs text-blue-100 font-medium mt-1">
            Sistem Manajemen & Monitoring Poin Pelanggaran Kedisiplinan
          </p>
          <div className="mt-3 inline-block bg-white/15 px-3 py-1 rounded-full text-[10px] font-mono tracking-wider text-blue-100 uppercase">
            Supabase PostgreSQL Engine
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {errorMessage && (
            <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-xl text-xs font-semibold">
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <UserIcon className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username"
                disabled={loading}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                disabled={loading}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-blue-500/20 transition disabled:opacity-50"
          >
            {loading ? (
              <span>Memeriksa Akses...</span>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Masuk Aplikasi</span>
              </>
            )}
          </button>

          {/* Security Footer Note */}
          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400 font-medium">
              Akses terenkripsi Supabase Authentication & RLS Authorization.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
