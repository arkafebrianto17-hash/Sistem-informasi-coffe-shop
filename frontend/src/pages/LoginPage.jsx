import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogIn, Store, User, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleHomeRoute } from '../utils/format';

export default function LoginPage() {
  const { login, registerPelanggan } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi.');
      return;
    }
    if (mode === 'register' && (!nama.trim() || password.length < 6)) {
      setError('Nama wajib diisi dan password minimal 6 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await login(username.trim(), password)
          : await registerPelanggan(nama.trim(), username.trim(), password);
      navigate(getRoleHomeRoute(user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Gagal masuk ke sistem.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7EFE5] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl bg-[#FCF9F5] rounded-3xl shadow-2xl overflow-hidden border border-[#E2CCB5] grid grid-cols-1 lg:grid-cols-12">
        {/* Brand Panel */}
        <div className="lg:col-span-6 relative bg-gradient-to-br from-[#2B1810] via-[#3D2419] to-[#1D0F0A] text-[#FCF9F5] p-8 sm:p-10 flex flex-col justify-between overflow-hidden">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <img
              src="/assets/banner-bianconero.png"
              alt="Banner BIANCONERO"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="relative z-10 flex flex-col items-center lg:items-start text-center lg:text-left">
            <div className="w-24 h-24 rounded-full p-1 bg-[#F7EFE5]/15 border-2 border-[#E2CCB5]/40 shadow-xl mb-5">
              <img
                src="/assets/logo-bianconero.png"
                alt="Logo BIANCONERO Coffee Corner"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-wide text-[#FCF9F5]">
              BIANCONERO
            </h1>
            <p className="font-display italic text-xl text-[#EBDCCB] mt-1">Coffee Corner</p>
            <div className="mt-4 inline-block px-4 py-1.5 rounded-full bg-[#6D1D26]/90 border border-[#E2CCB5]/30 text-xs sm:text-sm font-medium text-[#FCF9F5]">
              Budaya Ngopi tanpa Alkohol, tanpa Narkoba
            </div>
          </div>

          <div className="relative z-10 mt-8">
            <div className="rounded-2xl overflow-hidden border border-white/15 shadow-lg bg-black/20">
              <img
                src="/assets/coffee-beans-cup.png"
                alt="Secangkir Kopi BIANCONERO"
                className="w-full h-40 object-cover"
              />
            </div>
            <p className="mt-4 text-xs text-[#D7BEA5] leading-relaxed">
              Jl. Palapa Pelataran Kantor PLUT, Kec. Oebobo — Kota Kupang, NTT
            </p>
          </div>
        </div>

        {/* Form Panel */}
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2B1810]">
              {mode === 'login' ? 'Selamat Datang!' : 'Daftar Pelanggan'}
            </h2>
            <p className="text-sm text-[#7A5B47] mt-1">
              {mode === 'login'
                ? 'Masuk ke sistem BIANCONERO sesuai akun Anda.'
                : 'Buat akun pelanggan untuk memesan menu dan memantau status pesanan.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#EFE1D1] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition flex items-center justify-center gap-2 ${
                mode === 'login'
                  ? 'bg-[#6D1D26] text-white shadow'
                  : 'text-[#543324] hover:text-[#2B1810]'
              }`}
            >
              <LogIn className="w-4 h-4" /> Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition flex items-center justify-center gap-2 ${
                mode === 'register'
                  ? 'bg-[#6D1D26] text-white shadow'
                  : 'text-[#543324] hover:text-[#2B1810]'
              }`}
            >
              <UserPlus className="w-4 h-4" /> Daftar Pelanggan
            </button>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#543324] mb-1.5">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#8B6A55] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Arka Yoanda"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E2CCB5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D1D26]/30 focus:border-[#6D1D26]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#543324] mb-1.5">Username</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#8B6A55] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  autoComplete="username"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E2CCB5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D1D26]/30 focus:border-[#6D1D26]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#543324] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8B6A55] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E2CCB5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D1D26]/30 focus:border-[#6D1D26]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B6A55] hover:text-[#2B1810]"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#6D1D26] hover:bg-[#58151D] text-white font-bold text-sm shadow-lg shadow-[#6D1D26]/20 transition disabled:opacity-60"
            >
              {submitting
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk ke Sistem'
                  : 'Daftar & Masuk'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E2CCB5] flex flex-col sm:flex-row items-center justify-between gap-3">
            <Link
              to="/pelanggan"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#6D1D26] hover:underline"
            >
              <Store className="w-4 h-4" />
              Lihat Halaman Menu Pelanggan
            </Link>
            <span className="text-[11px] text-[#8B6A55]">
              Role: Admin • Kasir • Barista • Pelanggan
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
