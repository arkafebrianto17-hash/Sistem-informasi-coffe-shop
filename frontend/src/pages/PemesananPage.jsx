import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ClipboardList,
  Eye,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import MenuThumb from '../components/MenuThumb';
import { apiRequest } from '../lib/api';
import { formatDateTime, formatRupiah, getStatusBadgeClass } from '../utils/format';

const CATEGORIES = [
  'Semua',
  'Bianconero Coffee',
  'Black Coffee',
  'Non Coffee',
  'Bianco Snack',
];

export default function PemesananPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('buat'); // 'buat' | 'daftar'
  const [menus, setMenus] = useState([]);
  const [tables, setTables] = useState([]);
  const [orders, setOrders] = useState([]);

  const [kategori, setKategori] = useState('Semua');
  const [searchMenu, setSearchMenu] = useState('');
  const [cart, setCart] = useState([]);
  const [tipePesanan, setTipePesanan] = useState('Dine-In');
  const [idMeja, setIdMeja] = useState('');
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Daftar pesanan states
  const [searchOrder, setSearchOrder] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [detailOrder, setDetailOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState('');

  async function loadInitial() {
    try {
      const [menuRes, mejaRes] = await Promise.all([
        apiRequest('/api/menu?status_menu=Aktif'),
        apiRequest('/api/meja'),
      ]);
      setMenus(menuRes);
      setTables(mejaRes);
      const firstAvail = mejaRes.find((m) => m.status_meja === 'Tersedia') || mejaRes[0];
      if (firstAvail && !idMeja) setIdMeja(String(firstAvail.id_meja));
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadOrders() {
    try {
      const params = new URLSearchParams();
      if (searchOrder.trim()) params.set('q', searchOrder.trim());
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiRequest(`/api/pesanan?${params.toString()}`);
      setOrders(res);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadInitial();
  }, []);

  useEffect(() => {
    if (tab === 'daftar') loadOrders();
  }, [tab, searchOrder, statusFilter]);

  function addToCart(menu) {
    setError('');
    setSuccessMsg('');
    setCart((prev) => {
      const existing = prev.find((c) => c.id_menu === menu.id_menu);
      if (existing) {
        return prev.map((c) =>
          c.id_menu === menu.id_menu ? { ...c, jumlah: c.jumlah + 1 } : c
        );
      }
      return [...prev, { ...menu, jumlah: 1 }];
    });
  }

  function updateQty(idMenu, delta) {
    setCart((prev) =>
      prev
        .map((c) => (c.id_menu === idMenu ? { ...c, jumlah: c.jumlah + delta } : c))
        .filter((c) => c.jumlah > 0)
    );
  }

  function removeItem(idMenu) {
    setCart((prev) => prev.filter((c) => c.id_menu !== idMenu));
  }

  const total = cart.reduce((sum, item) => sum + Number(item.harga_jual) * item.jumlah, 0);

  async function submitOrder(goToPayment = false) {
    setError('');
    setSuccessMsg('');
    if (cart.length === 0) {
      setError('Keranjang masih kosong. Pilih minimal satu menu.');
      return;
    }
    if (tipePesanan === 'Dine-In' && !idMeja) {
      setError('Silakan pilih meja untuk pesanan Dine-In.');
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
      await loadInitial();

      if (goToPayment) {
        navigate(`/pembayaran?pesanan=${created.id_pesanan}`);
      } else {
        setSuccessMsg(`Pesanan ${created.kode_pesanan} tersimpan dan menunggu pembayaran kasir sebelum masuk antrean Barista.`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelOrder() {
    if (!cancelReason.trim()) {
      setCancelError('Alasan pembatalan wajib diisi.');
      return;
    }
    try {
      setCancelError('');
      await apiRequest(`/api/pesanan/${detailOrder.id_pesanan}/status`, {
        method: 'PATCH',
        body: { status_pesanan: 'Dibatalkan', alasan: cancelReason.trim() },
      });
      setDetailOrder(null);
      setCancelReason('');
      loadOrders();
      loadInitial();
    } catch (err) {
      setCancelError(err.message);
    }
  }

  const filteredMenus = menus.filter((m) => {
    const matchCat = kategori === 'Semua' || m.kategori === kategori;
    const matchSearch = m.nama_menu.toLowerCase().includes(searchMenu.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <AppLayout
      title="Pengelolaan Pesanan"
      subtitle="Buat pesanan baru atau pantau seluruh pesanan masuk BIANCONERO"
      headerActions={
        <div className="flex bg-[#EFE1D1] p-1 rounded-xl">
          <button
            onClick={() => setTab('buat')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'buat' ? 'bg-[#6D1D26] text-white shadow-sm' : 'text-[#543324]'
            }`}
          >
            <Utensils className="w-3.5 h-3.5" /> Buat Pesanan
          </button>
          <button
            onClick={() => setTab('daftar')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'daftar' ? 'bg-[#6D1D26] text-white shadow-sm' : 'text-[#543324]'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" /> Daftar Pesanan
          </button>
        </div>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {successMsg}
        </div>
      )}

      {tab === 'buat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Catalog */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8B6A55] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchMenu}
                onChange={(e) => setSearchMenu(e.target.value)}
                placeholder="Cari menu BIANCONERO..."
                className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-[#E2CCB5] bg-[#FCF9F5] text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[#6D1D26]/30"
              />
            </div>

            {/* Category Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setKategori(cat)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition border ${
                    kategori === cat
                      ? 'bg-[#6D1D26] text-white border-[#6D1D26] shadow-sm'
                      : 'bg-[#FCF9F5] text-[#543324] border-[#E2CCB5] hover:bg-[#EFE1D1]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Menu Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredMenus.map((m) => (
                <button
                  key={m.id_menu}
                  type="button"
                  onClick={() => addToCart(m)}
                  className="text-left bg-[#FCF9F5] hover:bg-white border border-[#E2CCB5] hover:border-[#6D1D26] rounded-2xl p-3.5 shadow-sm transition flex items-center gap-3 group"
                >
                  <MenuThumb item={m} size="md" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-[#2B1810] leading-snug line-clamp-2">
                      {m.nama_menu}
                    </p>
                    <p className="text-[11px] text-[#7A5B47] mt-0.5">{m.kategori}</p>
                    <span className="inline-block mt-2 px-3 py-0.5 rounded-full bg-[#6D1D26] group-hover:bg-[#58151D] text-white text-xs font-bold">
                      {formatRupiah(m.harga_jual)}
                    </span>
                  </div>
                </button>
              ))}
              {filteredMenus.length === 0 && (
                <div className="col-span-full py-10 text-center text-sm text-[#7A5B47] bg-[#FCF9F5] rounded-2xl border border-[#E2CCB5]">
                  Menu tidak ditemukan.
                </div>
              )}
            </div>
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-4 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl shadow-md overflow-hidden lg:sticky lg:top-20">
            <div className="bg-[#6D1D26] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                <h3 className="font-bold text-base">Ringkasan Pesanan</h3>
              </div>
              <span className="text-xs bg-white/20 px-2.5 py-0.5 rounded-full font-bold">
                {cart.reduce((s, i) => s + i.jumlah, 0)} item
              </span>
            </div>

            <div className="p-4 space-y-4">
              {/* Dine-In / Takeaway */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTipePesanan('Dine-In')}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                    tipePesanan === 'Dine-In'
                      ? 'bg-[#6D1D26] text-white border-[#6D1D26]'
                      : 'bg-[#F7EFE5] text-[#543324] border-[#E2CCB5]'
                  }`}
                >
                  <Utensils className="w-4 h-4" /> Dine-In
                </button>
                <button
                  type="button"
                  onClick={() => setTipePesanan('Takeaway')}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                    tipePesanan === 'Takeaway'
                      ? 'bg-[#6D1D26] text-white border-[#6D1D26]'
                      : 'bg-[#F7EFE5] text-[#543324] border-[#E2CCB5]'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" /> Takeaway
                </button>
              </div>

              {tipePesanan === 'Dine-In' && (
                <div>
                  <label className="block text-xs font-semibold text-[#543324] mb-1">
                    Pilih Meja
                  </label>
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
                </div>
              )}

              {/* Cart Items */}
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={item.id_menu}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F7EFE5] border border-[#E2CCB5]"
                  >
                    <MenuThumb item={item} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#2B1810] truncate">{item.nama_menu}</p>
                      <p className="text-[11px] text-[#7A5B47]">
                        {formatRupiah(item.harga_jual * item.jumlah)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id_menu, -1)}
                        className="w-6 h-6 rounded-lg bg-white border border-[#E2CCB5] flex items-center justify-center hover:bg-[#EFE1D1]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold">{item.jumlah}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id_menu, 1)}
                        className="w-6 h-6 rounded-lg bg-white border border-[#E2CCB5] flex items-center justify-center hover:bg-[#EFE1D1]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id_menu)}
                        className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg ml-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {cart.length === 0 && (
                  <p className="text-xs text-center text-[#7A5B47] py-6">
                    Klik menu di sebelah kiri untuk menambahkan ke pesanan.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#543324] mb-1">
                  Catatan Pesanan (opsional)
                </label>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Contoh: Less sugar, es dipisah..."
                  className="w-full px-3 py-2 rounded-xl border border-[#E2CCB5] bg-white text-xs"
                />
              </div>

              <div className="pt-3 border-t border-[#E2CCB5] space-y-1">
                <div className="flex justify-between text-xs text-[#7A5B47]">
                  <span>Subtotal</span>
                  <span>{formatRupiah(total)}</span>
                </div>
                <div className="flex justify-between text-lg font-extrabold text-[#2B1810]">
                  <span>Total</span>
                  <span className="text-[#6D1D26]">{formatRupiah(total)}</span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={submitting || cart.length === 0}
                  onClick={() => submitOrder(true)}
                  className="w-full py-3 rounded-xl bg-[#6D1D26] hover:bg-[#58151D] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
                >
                  <span>Lanjut Pembayaran</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={submitting || cart.length === 0}
                  onClick={() => submitOrder(false)}
                  className="w-full py-2.5 rounded-xl bg-[#EFE1D1] hover:bg-[#E2CCB5] text-[#2B1810] text-xs font-bold disabled:opacity-50"
                >
                  Simpan Pesanan (Bayar Nanti)
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Tab Daftar Pesanan */
        <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8B6A55] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchOrder}
                onChange={(e) => setSearchOrder(e.target.value)}
                placeholder="Cari nomor pesanan, meja, atau nama..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
            >
              <option value="">Semua Status</option>
              <option value="Menunggu">Menunggu</option>
              <option value="Diproses">Diproses</option>
              <option value="Selesai">Selesai</option>
              <option value="Dibatalkan">Dibatalkan</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F7EFE5] text-[#543324] text-xs uppercase">
                  <th className="py-3 px-3 text-left rounded-l-lg">Kode</th>
                  <th className="py-3 px-3 text-left">Tanggal</th>
                  <th className="py-3 px-3 text-left">Tipe / Meja</th>
                  <th className="py-3 px-3 text-left">Pencatat</th>
                  <th className="py-3 px-3 text-right">Total</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center">Bayar</th>
                  <th className="py-3 px-3 text-center rounded-r-lg">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE1D1]">
                {orders.map((o) => (
                  <tr key={o.id_pesanan} className="hover:bg-[#F7EFE5]/60">
                    <td className="py-3 px-3 font-bold">{o.kode_pesanan}</td>
                    <td className="py-3 px-3 text-xs text-[#7A5B47]">
                      {formatDateTime(o.tanggal_pesanan)}
                    </td>
                    <td className="py-3 px-3 text-xs">
                      {o.tipe_pesanan} {o.nomor_meja ? `• ${o.nomor_meja}` : ''}
                    </td>
                    <td className="py-3 px-3 text-xs">{o.nama_pengguna}</td>
                    <td className="py-3 px-3 text-right font-bold">{formatRupiah(o.total)}</td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadgeClass(
                          o.status_pesanan
                        )}`}
                      >
                        {o.status_pesanan}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      {o.id_transaksi ? (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          {o.metode_pembayaran}
                        </span>
                      ) : o.status_pesanan !== 'Dibatalkan' ? (
                        <button
                          onClick={() => navigate(`/pembayaran?pesanan=${o.id_pesanan}`)}
                          className="px-2.5 py-0.5 rounded-lg bg-[#6D1D26] text-white text-[11px] font-semibold"
                        >
                          Bayar
                        </button>
                      ) : (
                        <span className="text-xs text-[#7A5B47]">-</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => {
                          setDetailOrder(o);
                          setCancelReason('');
                          setCancelError('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2CCB5] hover:bg-[#EFE1D1] text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> Detail
                      </button>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan="8" className="py-8 text-center text-[#7A5B47]">
                      Belum ada data pesanan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Detail & Batal */}
      {detailOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E2CCB5] pb-3 mb-4">
              <div>
                <h4 className="text-lg font-extrabold">{detailOrder.kode_pesanan}</h4>
                <p className="text-xs text-[#7A5B47]">
                  {formatDateTime(detailOrder.tanggal_pesanan)} • {detailOrder.tipe_pesanan}{' '}
                  {detailOrder.nomor_meja || ''}
                </p>
              </div>
              <button
                onClick={() => setDetailOrder(null)}
                className="p-1.5 rounded-lg hover:bg-[#EFE1D1]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 mb-4">
              {detailOrder.items.map((it) => (
                <div
                  key={it.id_detail}
                  className="flex items-center justify-between gap-3 text-sm bg-[#F7EFE5] px-3 py-2 rounded-xl"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <MenuThumb item={it} size="sm" />
                    <span className="truncate"><strong>{it.jumlah}x</strong> {it.nama_menu}</span>
                  </span>
                  <span className="font-bold">{formatRupiah(it.subtotal)}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-between font-bold text-base py-2 border-t border-[#E2CCB5]">
              <span>Total</span>
              <span className="text-[#6D1D26]">{formatRupiah(detailOrder.total)}</span>
            </div>

            {detailOrder.catatan && (
              <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 whitespace-pre-line">
                <strong>Catatan:</strong> {detailOrder.catatan}
              </div>
            )}

            {detailOrder.status_pesanan !== 'Selesai' &&
              detailOrder.status_pesanan !== 'Dibatalkan' && (
                <div className="mt-4 pt-4 border-t border-[#E2CCB5]">
                  <p className="text-xs font-semibold mb-2">Batalkan Pesanan (Wajib Alasan)</p>
                  {cancelError && <p className="text-xs text-rose-700 mb-2">{cancelError}</p>}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Masukkan alasan pembatalan..."
                      className="flex-1 px-3 py-2 rounded-xl border border-[#E2CCB5] bg-white text-xs"
                    />
                    <button
                      onClick={handleCancelOrder}
                      className="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold"
                    >
                      Batalkan
                    </button>
                  </div>
                </div>
              )}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
