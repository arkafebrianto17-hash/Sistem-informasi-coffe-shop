import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  LogIn,
  LogOut,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Utensils,
} from 'lucide-react';
import MenuThumb from '../components/MenuThumb';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDateTime, formatRupiah, getRoleHomeRoute, getStatusBadgeClass } from '../utils/format';

const CATEGORIES = [
  'Semua',
  'Bianconero Coffee',
  'Black Coffee',
  'Non Coffee',
  'Bianco Snack',
];

export default function PelangganPage() {
  const { user, logout, login, registerPelanggan } = useAuth();
  const [searchParams] = useSearchParams();
  const qrParam = searchParams.get('qr') || '';

  const [tab, setTab] = useState('menu'); // 'menu' | 'pesanan'
  const [menus, setMenus] = useState([]);
  const [tables, setTables] = useState([]);
  const [myOrders, setMyOrders] = useState([]);

  const [kategori, setKategori] = useState('Semua');
  const [q, setQ] = useState('');
  const [cart, setCart] = useState([]);
  const [tipePesanan, setTipePesanan] = useState('Dine-In');
  const [idMeja, setIdMeja] = useState('');
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successOrder, setSuccessOrder] = useState(null);

  // Quick login modal if guest scanned QR and wants to order
  const [authModal, setAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authNama, setAuthNama] = useState('');
  const [authUser, setAuthUser] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authError, setAuthError] = useState('');

  async function loadPublicData() {
    try {
      const [menuRes, mejaRes] = await Promise.all([
        apiRequest('/api/menu?status_menu=Aktif'),
        apiRequest('/api/meja'),
      ]);
      setMenus(menuRes);
      setTables(mejaRes);

      if (qrParam) {
        const matched = mejaRes.find((m) => m.qr_code === qrParam);
        if (matched) {
          setTipePesanan('Dine-In');
          setIdMeja(String(matched.id_meja));
        }
      } else if (mejaRes.length > 0 && !idMeja) {
        const avail = mejaRes.find((m) => m.status_meja === 'Tersedia') || mejaRes[0];
        setIdMeja(String(avail.id_meja));
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadMyOrders() {
    if (!user) return;
    try {
      const res = await apiRequest('/api/pesanan');
      setMyOrders(res);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadPublicData();
  }, [qrParam]);

  useEffect(() => {
    if (user) {
      loadMyOrders();
      const iv = setInterval(loadMyOrders, 10000);
      return () => clearInterval(iv);
    }
  }, [user]);

  function addToCart(m) {
    setSuccessOrder(null);
    setCart((prev) => {
      const ex = prev.find((c) => c.id_menu === m.id_menu);
      if (ex) {
        return prev.map((c) => (c.id_menu === m.id_menu ? { ...c, jumlah: c.jumlah + 1 } : c));
      }
      return [...prev, { ...m, jumlah: 1 }];
    });
  }

  function updateQty(idMenu, delta) {
    setCart((prev) =>
      prev
        .map((c) => (c.id_menu === idMenu ? { ...c, jumlah: c.jumlah + delta } : c))
        .filter((c) => c.jumlah > 0)
    );
  }

  const total = cart.reduce((s, c) => s + Number(c.harga_jual) * c.jumlah, 0);
  const cartItemCount = cart.reduce((count, item) => count + item.jumlah, 0);

  async function handleCheckout() {
    setError('');
    if (!user) {
      setAuthModal(true);
      return;
    }
    if (cart.length === 0) {
      setError('Keranjang masih kosong.');
      return;
    }
    if (tipePesanan === 'Dine-In' && !idMeja) {
      setError('Pilih meja terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiRequest('/api/pesanan', {
        method: 'POST',
        body: {
          tipe_pesanan: tipePesanan,
          id_meja: tipePesanan === 'Dine-In' ? Number(idMeja) : null,
          catatan: catatan.trim(),
          items: cart.map((c) => ({ id_menu: c.id_menu, jumlah: c.jumlah })),
        },
      });
      setCart([]);
      setCatatan('');
      setSuccessOrder(created);
      await loadMyOrders();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickAuth(e) {
    e.preventDefault();
    setAuthError('');
    try {
      if (authMode === 'login') {
        await login(authUser.trim(), authPass);
      } else {
        await registerPelanggan(authNama.trim(), authUser.trim(), authPass);
      }
      setAuthModal(false);
    } catch (err) {
      setAuthError(err.message);
    }
  }

  const filteredMenus = menus.filter((m) => {
    const matchCat = kategori === 'Semua' || m.kategori === kategori;
    const matchQ = m.nama_menu.toLowerCase().includes(q.toLowerCase());
    return matchCat && matchQ;
  });

  const selectedTableObj = tables.find((t) => String(t.id_meja) === String(idMeja));

  return (
    <div className={`min-h-screen bg-[#F7F0E4] text-[#2B160D] ${cart.length > 0 && tab === 'menu' ? 'cart-page-bottom-space' : ''}`}>
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-[#2B160D] text-[#FFFCF7] border-b border-white/10 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <img
              src="/assets/logo-bianconero.png"
              alt="Logo BIANCONERO"
              className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full object-contain bg-white/10 p-0.5"
            />
            <div className="min-w-0">
              <h1 className="truncate whitespace-nowrap font-extrabold text-[13px] sm:text-base tracking-wide">
                BIANCONERO Coffee Corner
              </h1>
              <p className="text-[11px] text-[#D7BEA5] hidden sm:block">
                Budaya Ngopi tanpa Alkohol, tanpa Narkoba
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {user && user.role !== 'PELANGGAN' && (
              <Link
                to={getRoleHomeRoute(user.role)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold"
              >
                Kembali ke Dashboard
              </Link>
            )}
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-xs text-[#EBDCCB] font-medium">
                  Halo, {user.nama}
                </span>
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl bg-[#721B2D] hover:bg-[#58151D] text-xs font-bold transition-colors active:scale-95"
                >
                  <LogOut className="w-3.5 h-3.5" /> Keluar
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModal(true)}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-lg sm:rounded-xl bg-[#721B2D] hover:bg-[#58151D] text-xs font-bold transition-colors active:scale-95"
              >
                <LogIn className="w-3.5 h-3.5" /> Masuk / Daftar
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-5 sm:px-6 py-5 sm:py-6 space-y-5 sm:space-y-6">
        {/* Authentic Banner */}
        <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[#E5D4C2] shadow-md bg-[#2B160D]">
          <img
            src="/assets/banner-bianconero.png"
            alt="Banner Resmi BIANCONERO Coffee Corner"
            className="block w-full aspect-[7/2] object-cover bg-[#2B160D]"
          />
          <div className="bg-[#2B160D]/95 text-[#F7F0E4] px-4 sm:px-5 py-2 sm:py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#E5D4C2]" />
              Jl. Palapa Pelataran Kantor PLUT, Kec. Oebobo — Kota Kupang, NTT
            </span>
            {qrParam && selectedTableObj && (
              <span className="px-3 py-1 rounded-full bg-[#721B2D] text-white font-bold">
                QR Meja Terdeteksi: {selectedTableObj.nomor_meja}
              </span>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-3">
          <div className="grid w-full grid-cols-2 gap-1 rounded-xl bg-[#F7F0E4] p-1 border border-[#E5D4C2]">
            <button
              onClick={() => setTab('menu')}
              aria-pressed={tab === 'menu'}
              className={`min-h-10 sm:min-h-11 px-1.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-2 transition-colors duration-200 active:scale-[0.98] ${
                tab === 'menu' ? 'bg-[#721B2D] text-white shadow-sm' : 'text-[#543324] hover:bg-white/70'
              }`}
            >
              <Utensils className="w-4 h-4 shrink-0" /> <span>Menu Kami</span>
            </button>
            <button
              onClick={() => setTab('pesanan')}
              aria-pressed={tab === 'pesanan'}
              className={`min-h-10 sm:min-h-11 px-1.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-2 transition-colors duration-200 active:scale-[0.98] ${
                tab === 'pesanan' ? 'bg-[#721B2D] text-white shadow-sm' : 'text-[#543324] hover:bg-white/70'
              }`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" /> <span className="min-w-0 truncate">Status Pesanan</span>
              <span key={myOrders.length} className={`min-w-5 h-5 px-1 rounded-full text-[10px] leading-5 text-center animate-cart-pop ${tab === 'pesanan' ? 'bg-white/20 text-white' : 'bg-[#E5D4C2] text-[#2B160D]'}`}>
                {myOrders.length}
              </span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {successOrder && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold text-sm">
                  Pesanan {successOrder.kode_pesanan} berhasil dibuat.
                </p>
                <p className="text-xs">
                  Status: <strong>{successOrder.status_pesanan}</strong>. Bayar di kasir agar pesanan
                  masuk ke antrean Barista.
                </p>
              </div>
            </div>
            <button
              onClick={() => setTab('pesanan')}
              className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold shrink-0"
            >
              Lacak Pesanan
            </button>
          </div>
        )}

        {tab === 'menu' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            {/* Menu Catalog */}
            <div className="lg:col-span-8 space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-[#8B6A55] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cari menu favorit..."
                  className="h-11 sm:h-12 w-full pl-10 sm:pl-11 pr-4 rounded-xl border border-[#E5D4C2] bg-[#FFFCF7] text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[#721B2D]/20"
                />
              </div>

              <div className="relative -mx-5 sm:mx-0">
                <div className="scrollbar-hidden flex gap-1.5 overflow-x-auto overscroll-x-contain px-5 pb-1 sm:gap-2 sm:px-0">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c}
                      onClick={() => setKategori(c)}
                      className={`min-h-11 px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap border transition-colors duration-200 active:scale-95 ${
                        kategori === c
                          ? 'bg-[#721B2D] text-white border-[#721B2D]'
                          : 'bg-[#FFFCF7] text-[#543324] border-[#E5D4C2] hover:bg-[#EFE1D1]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <span aria-hidden="true" className="pointer-events-none absolute right-0 top-0 bottom-1 w-8 bg-gradient-to-l from-[#F7F0E4] to-transparent sm:hidden" />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
                {filteredMenus.map((m) => (
                  <div
                    key={m.id_menu}
                    className="min-w-0 h-full bg-[#FFFCF7] border border-[#E5D4C2] rounded-2xl p-2.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5 sm:gap-3 transition-shadow hover:shadow-md"
                  >
                    <div className="min-w-0">
                      <MenuThumb item={m} size="lg" className="mb-2.5 sm:mb-3 rounded-xl sm:rounded-2xl" />
                      <h4
                        style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                        className="min-h-10 font-bold text-[13px] sm:text-sm text-[#2B160D] leading-snug"
                      >
                        {m.nama_menu}
                      </h4>
                      <p className="truncate text-[10px] sm:text-[11px] text-[#7A5B47] mt-0.5">{m.kategori}</p>
                    </div>
                    <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-[#E5D4C2]">
                      <span className="font-extrabold text-[12px] sm:text-sm text-[#721B2D] whitespace-nowrap">
                        {formatRupiah(m.harga_jual)}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCart(m)}
                        aria-label={`Pesan ${m.nama_menu}`}
                        className="min-h-9 min-w-9 px-2 sm:px-3 py-1.5 rounded-lg sm:rounded-xl bg-[#721B2D] hover:bg-[#58151D] text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition-transform duration-150 active:scale-90"
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" /> <span className="sr-only md:not-sr-only">Pesan</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Customer Cart */}
            <div id="customer-cart" className="scroll-mt-24 lg:col-span-4 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl shadow-md overflow-hidden lg:sticky lg:top-20">
              <div className="bg-[#2B1810] text-white px-5 py-3.5 flex items-center justify-between">
                <span className="font-bold text-base inline-flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5" /> Keranjang Anda
                </span>
                <span className="text-xs bg-[#6D1D26] px-2.5 py-0.5 rounded-full font-bold">
                  {cart.reduce((s, i) => s + i.jumlah, 0)} item
                </span>
              </div>

              <div className="p-4 space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTipePesanan('Dine-In')}
                    className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
                      tipePesanan === 'Dine-In'
                        ? 'bg-[#6D1D26] text-white border-[#6D1D26]'
                        : 'bg-[#F7EFE5] text-[#543324] border-[#E2CCB5]'
                    }`}
                  >
                    <Utensils className="w-3.5 h-3.5" /> Dine-In
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipePesanan('Takeaway')}
                    className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
                      tipePesanan === 'Takeaway'
                        ? 'bg-[#6D1D26] text-white border-[#6D1D26]'
                        : 'bg-[#F7EFE5] text-[#543324] border-[#E2CCB5]'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" /> Takeaway
                  </button>
                </div>

                {tipePesanan === 'Dine-In' && (
                  <select
                    value={idMeja}
                    onChange={(e) => setIdMeja(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm font-medium"
                  >
                    <option value="">-- Pilih Meja --</option>
                    {tables.map((t) => (
                      <option key={t.id_meja} value={t.id_meja}>
                        {t.nomor_meja} ({t.status_meja})
                      </option>
                    ))}
                  </select>
                )}

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {cart.map((c) => (
                    <div
                      key={c.id_menu}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F7EFE5] border border-[#E2CCB5]"
                    >
                      <MenuThumb item={c} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{c.nama_menu}</p>
                        <p className="text-[11px] text-[#7A5B47]">
                          {formatRupiah(c.harga_jual * c.jumlah)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => updateQty(c.id_menu, -1)}
                          className="w-6 h-6 rounded-lg bg-white border border-[#E2CCB5] flex items-center justify-center"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold">{c.jumlah}</span>
                        <button
                          onClick={() => updateQty(c.id_menu, 1)}
                          className="w-6 h-6 rounded-lg bg-white border border-[#E2CCB5] flex items-center justify-center"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => setCart((p) => p.filter((x) => x.id_menu !== c.id_menu))}
                          className="p-1 text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {cart.length === 0 && (
                    <p className="text-xs text-center text-[#7A5B47] py-6">
                      Keranjang kosong. Pilih menu favorit Anda!
                    </p>
                  )}
                </div>

                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Catatan tambahan (mis. tanpa gula)..."
                  className="w-full px-3 py-2 rounded-xl border border-[#E2CCB5] bg-white text-xs"
                />

                <div className="pt-3 border-t border-[#E2CCB5] flex justify-between font-extrabold text-base">
                  <span>Total</span>
                  <span className="text-[#6D1D26]">{formatRupiah(total)}</span>
                </div>

                <button
                  type="button"
                  disabled={submitting || cart.length === 0}
                  onClick={handleCheckout}
                  className="w-full py-3 rounded-xl bg-[#6D1D26] hover:bg-[#58151D] text-white text-sm font-bold shadow-md disabled:opacity-50"
                >
                  {submitting
                    ? 'Mengirim Pesanan...'
                    : user
                      ? 'Buat Pesanan Sekarang'
                      : 'Masuk untuk Mengirim Pesanan'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Status Pesanan Saya */
          <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
            {!user ? (
              <div className="text-center py-10 space-y-3">
                <p className="text-sm text-[#543324]">
                  Silakan masuk sebagai Pelanggan untuk melihat riwayat dan status pesanan Anda.
                </p>
                <button
                  onClick={() => setAuthModal(true)}
                  className="px-5 py-2.5 rounded-xl bg-[#6D1D26] text-white text-sm font-bold"
                >
                  Masuk / Daftar Pelanggan
                </button>
              </div>
            ) : myOrders.length === 0 ? (
              <p className="text-center py-10 text-sm text-[#7A5B47]">
                Anda belum membuat pesanan.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myOrders.map((o) => (
                  <div
                    key={o.id_pesanan}
                    className="p-4 rounded-2xl bg-[#F7EFE5] border border-[#E2CCB5] space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-base">{o.kode_pesanan}</span>
                      <span
                        className={`px-3 py-0.5 rounded-full text-xs font-bold border ${getStatusBadgeClass(
                          o.status_pesanan
                        )}`}
                      >
                        {o.status_pesanan}
                      </span>
                    </div>
                    <p className="text-xs text-[#7A5B47]">
                      {formatDateTime(o.tanggal_pesanan)} • {o.tipe_pesanan}{' '}
                      {o.nomor_meja ? `(${o.nomor_meja})` : ''}
                    </p>
                    <ul className="text-xs space-y-1 bg-white/70 p-2.5 rounded-xl">
                      {o.items.map((it) => (
                        <li key={it.id_detail} className="flex items-center justify-between gap-2">
                          <span>
                            <MenuThumb item={it} size="sm" className="mr-2 align-middle" />
                            {it.jumlah}x {it.nama_menu}
                          </span>
                          <span className="font-semibold">{formatRupiah(it.subtotal)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex justify-between items-center pt-1 font-bold text-sm">
                      <span>Total: {formatRupiah(o.total)}</span>
                      <span className="text-xs text-[#543324]">
                        {o.id_transaksi ? `Lunas (${o.metode_pembayaran})` : 'Bayar di Kasir'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {cart.length > 0 && tab === 'menu' && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 px-5 pt-2 bg-gradient-to-t from-[#F7F0E4] via-[#F7F0E4]/95 to-transparent lg:hidden"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}
        >
          <button
            type="button"
            onClick={() => document.getElementById('customer-cart')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
            className="w-full min-h-14 rounded-2xl bg-[#721B2D] px-4 py-2.5 text-white shadow-lg flex items-center justify-between gap-3 transition-transform active:scale-[0.98]"
          >
            <span className="flex min-w-0 items-center gap-3 text-left">
              <span key={cartItemCount} className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 animate-cart-pop">
                <ShoppingCart className="h-4 w-4" />
                <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-[#FFFCF7] px-1 text-[9px] font-bold leading-4 text-[#721B2D] text-center">
                  {cartItemCount}
                </span>
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold">Lihat Keranjang</span>
                <span className="block text-[11px] text-white/75">{cartItemCount} produk</span>
              </span>
            </span>
            <span className="shrink-0 text-sm font-extrabold">{formatRupiah(total)}</span>
          </button>
        </div>
      )}

      {/* Auth Modal */}
      {authModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h4 className="font-extrabold text-lg">
                {authMode === 'login' ? 'Masuk Pelanggan' : 'Daftar Akun Pelanggan'}
              </h4>
              <button onClick={() => setAuthModal(false)} className="text-xs font-bold px-2 py-1">
                Tutup
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#EFE1D1] mb-4">
              <button
                onClick={() => setAuthMode('login')}
                className={`py-1.5 rounded-lg text-xs font-bold ${
                  authMode === 'login' ? 'bg-[#6D1D26] text-white' : ''
                }`}
              >
                Masuk
              </button>
              <button
                onClick={() => setAuthMode('register')}
                className={`py-1.5 rounded-lg text-xs font-bold ${
                  authMode === 'register' ? 'bg-[#6D1D26] text-white' : ''
                }`}
              >
                Daftar Baru
              </button>
            </div>
            {authError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {authError}
              </div>
            )}
            <form onSubmit={handleQuickAuth} className="space-y-3">
              {authMode === 'register' && (
                <input
                  type="text"
                  value={authNama}
                  onChange={(e) => setAuthNama(e.target.value)}
                  placeholder="Nama Lengkap"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                />
              )}
              <input
                type="text"
                value={authUser}
                onChange={(e) => setAuthUser(e.target.value)}
                placeholder="Username"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
              />
              <input
                type="password"
                value={authPass}
                onChange={(e) => setAuthPass(e.target.value)}
                placeholder="Password"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#6D1D26] text-white text-sm font-bold"
              >
                {authMode === 'login' ? 'Masuk' : 'Daftar & Lanjut Pesan'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
