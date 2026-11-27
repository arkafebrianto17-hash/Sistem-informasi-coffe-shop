import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Coffee,
  Eye,
  Plus,
  ShoppingBag,
  Table2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import MenuThumb from '../components/MenuThumb';
import { SalesLineChart } from '../components/SalesChart';
import { apiRequest } from '../lib/api';
import { formatDateTime, formatRupiah, formatTime, getStatusBadgeClass } from '../utils/format';

export default function AdminDashboard() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [actionError, setActionError] = useState('');

  async function fetchDashboard(d = days) {
    try {
      setLoading(true);
      const res = await apiRequest(`/api/laporan/dashboard?days=${d}`);
      setData(res);
    } catch (err) {
      setError(err.message || 'Gagal memuat dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDashboard(days);
  }, [days]);

  async function openDetail(idPesanan) {
    try {
      setActionError('');
      setCancelReason('');
      const order = await apiRequest(`/api/pesanan/${idPesanan}`);
      setSelectedOrder(order);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCancelOrder() {
    if (!cancelReason.trim()) {
      setActionError('Alasan pembatalan wajib diisi.');
      return;
    }
    try {
      setActionError('');
      await apiRequest(`/api/pesanan/${selectedOrder.id_pesanan}/status`, {
        method: 'PATCH',
        body: { status_pesanan: 'Dibatalkan', alasan: cancelReason.trim() },
      });
      setSelectedOrder(null);
      fetchDashboard(days);
    } catch (err) {
      setActionError(err.message);
    }
  }

  const stats = data?.stats || {};
  const maxMenuQty = Math.max(...(data?.topMenus || []).map((m) => m.total_terjual), 1);

  return (
    <AppLayout
      title="Dashboard Admin"
      subtitle="Kelola pesanan, meja, menu, pengguna, dan pantau transaksi BIANCONERO"
      headerActions={
        <Link
          to="/pesanan"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6D1D26] hover:bg-[#58151D] text-white text-xs sm:text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Pesanan</span>
        </Link>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#6D1D26] text-white flex items-center justify-center shrink-0">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#7A5B47]">Total Pesanan (Hari Ini)</p>
            <p className="text-2xl font-extrabold text-[#2B1810]">
              {loading ? '...' : stats.pesanan_hari_ini}
            </p>
            <p className="text-[11px] text-[#7A5B47] mt-0.5">
              Menunggu: {stats.menunggu_semua || 0} • Diproses: {stats.diproses_semua || 0}
            </p>
          </div>
        </div>

        <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EFE1D1] text-[#6D1D26] flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#7A5B47]">Penjualan Hari Ini</p>
            <p className="text-2xl font-extrabold text-[#2B1810]">
              {loading ? '...' : formatRupiah(stats.penjualan_hari_ini)}
            </p>
            <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
              {stats.transaksi_hari_ini || 0} transaksi lunas
            </p>
          </div>
        </div>

        <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#3D2419] text-[#F7EFE5] flex items-center justify-center shrink-0">
            <Table2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#7A5B47]">Meja Terisi</p>
            <p className="text-2xl font-extrabold text-[#2B1810]">
              {loading ? '...' : `${stats.meja_terisi || 0} / ${stats.total_meja || 0}`}
            </p>
            <p className="text-[11px] text-[#7A5B47] mt-0.5">Pantau ketersediaan meja</p>
          </div>
        </div>

        <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E2CCB5] text-[#2B1810] flex items-center justify-center shrink-0">
            <Coffee className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#7A5B47]">Menu Aktif</p>
            <p className="text-2xl font-extrabold text-[#2B1810]">
              {loading ? '...' : stats.menu_aktif}
            </p>
            <p className="text-[11px] text-[#7A5B47] mt-0.5">Siap dipesan pelanggan</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Pesanan Terbaru & Status Meja */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
        <div className="xl:col-span-8 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-[#2B1810] border-l-4 border-[#6D1D26] pl-2.5">
              Pesanan Terbaru
            </h3>
            <Link
              to="/pesanan"
              className="text-xs font-semibold text-[#6D1D26] hover:underline inline-flex items-center gap-1"
            >
              Lihat Semua <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F7EFE5] text-[#543324] text-xs uppercase">
                  <th className="py-2.5 px-3 text-left rounded-l-lg">No. Pesanan</th>
                  <th className="py-2.5 px-3 text-left">Tipe</th>
                  <th className="py-2.5 px-3 text-left">Meja</th>
                  <th className="py-2.5 px-3 text-left">Waktu</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-center rounded-r-lg">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE1D1]">
                {(data?.recentOrders || []).map((o) => (
                  <tr key={o.id_pesanan} className="hover:bg-[#F7EFE5]/60">
                    <td className="py-3 px-3 font-bold text-[#2B1810]">{o.kode_pesanan}</td>
                    <td className="py-3 px-3 text-xs">{o.tipe_pesanan}</td>
                    <td className="py-3 px-3 text-xs">{o.nomor_meja || '-'}</td>
                    <td className="py-3 px-3 text-xs text-[#7A5B47]">
                      {formatTime(o.tanggal_pesanan)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold">{formatRupiah(o.total)}</td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full border ${getStatusBadgeClass(
                          o.status_pesanan
                        )}`}
                      >
                        {o.status_pesanan}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => openDetail(o.id_pesanan)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#6D1D26] hover:bg-[#58151D] text-white text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> Detail
                      </button>
                    </td>
                  </tr>
                ))}
                {!loading && !(data?.recentOrders || []).length && (
                  <tr>
                    <td colSpan="7" className="py-6 text-center text-sm text-[#7A5B47]">
                      Belum ada data pesanan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Status Meja */}
        <div className="xl:col-span-4 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-[#2B1810] border-l-4 border-[#6D1D26] pl-2.5">
              Status Meja
            </h3>
            <Link to="/meja" className="text-xs font-semibold text-[#6D1D26] hover:underline">
              Kelola Meja
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(data?.tables || []).slice(0, 6).map((mj) => {
              const terisi = mj.status_meja === 'Terisi';
              return (
                <div
                  key={mj.id_meja}
                  className={`p-3 rounded-xl border text-center ${
                    terisi
                      ? 'bg-rose-50/80 border-rose-200'
                      : 'bg-emerald-50/80 border-emerald-200'
                  }`}
                >
                  <Table2
                    className={`w-6 h-6 mx-auto mb-1 ${
                      terisi ? 'text-[#6D1D26]' : 'text-emerald-700'
                    }`}
                  />
                  <p className="text-sm font-bold text-[#2B1810]">{mj.nomor_meja}</p>
                  <span
                    className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white ${
                      terisi ? 'bg-[#6D1D26]' : 'bg-emerald-600'
                    }`}
                  >
                    {mj.status_meja}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Ringkasan Penjualan & Menu Terlaris */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-bold text-base text-[#2B1810] inline-flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#6D1D26]" />
              Ringkasan Penjualan
            </h3>
            <div className="flex gap-1.5">
              {[7, 30].map((d) => (
                <button
                  key={d}
                  onClick={() => setDays(d)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    days === d
                      ? 'bg-[#6D1D26] text-white'
                      : 'bg-[#F7EFE5] text-[#543324] hover:bg-[#EFE1D1]'
                  }`}
                >
                  {d} Hari
                </button>
              ))}
            </div>
          </div>
          <SalesLineChart data={data?.salesSeries || []} />
        </div>

        <div className="xl:col-span-4 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-[#2B1810]">Menu Terlaris</h3>
            <Link to="/laporan" className="text-xs font-semibold text-[#6D1D26] hover:underline">
              Laporan
            </Link>
          </div>
          <div className="space-y-3.5">
            {(data?.topMenus || []).map((m, idx) => {
              const pct = Math.round((m.total_terjual / maxMenuQty) * 100);
              return (
                <div key={m.id_menu} className="flex items-center gap-3">
                  <span className="w-5 text-xs font-extrabold text-[#6D1D26]">{idx + 1}</span>
                  <MenuThumb item={m} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[#2B1810] truncate">{m.nama_menu}</span>
                      <span className="font-bold text-[#543324] shrink-0 ml-2">
                        {m.total_terjual}x
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EFE1D1] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[#6D1D26]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
            {!loading && !(data?.topMenus || []).length && (
              <p className="text-sm text-[#7A5B47] text-center py-6">Belum ada data penjualan menu.</p>
            )}
          </div>
        </div>
      </div>

      {/* Modal Detail Pesanan */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E2CCB5] pb-3 mb-4">
              <div>
                <h4 className="text-lg font-extrabold text-[#2B1810]">
                  Detail {selectedOrder.kode_pesanan}
                </h4>
                <p className="text-xs text-[#7A5B47]">
                  {formatDateTime(selectedOrder.tanggal_pesanan)} • {selectedOrder.tipe_pesanan}{' '}
                  {selectedOrder.nomor_meja ? `(${selectedOrder.nomor_meja})` : ''}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg hover:bg-[#EFE1D1]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 mb-4">
              {selectedOrder.items.map((it) => (
                <div
                  key={it.id_detail}
                  className="flex items-center justify-between gap-3 text-sm bg-[#F7EFE5] px-3 py-2 rounded-xl"
                >
                  <MenuThumb item={it} size="sm" />
                  <div>
                    <p className="font-semibold text-[#2B1810]">{it.nama_menu}</p>
                    <p className="text-xs text-[#7A5B47]">
                      {it.jumlah} x {formatRupiah(it.harga_saat_pesan)}
                    </p>
                  </div>
                  <p className="font-bold text-[#2B1810]">{formatRupiah(it.subtotal)}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between py-2 border-t border-[#E2CCB5] font-bold text-base">
              <span>Total Pesanan</span>
              <span className="text-[#6D1D26]">{formatRupiah(selectedOrder.total)}</span>
            </div>

            {selectedOrder.catatan && (
              <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 whitespace-pre-line">
                <strong>Catatan:</strong> {selectedOrder.catatan}
              </div>
            )}

            {selectedOrder.status_pesanan !== 'Selesai' &&
              selectedOrder.status_pesanan !== 'Dibatalkan' && (
                <div className="mt-4 pt-4 border-t border-[#E2CCB5]">
                  <p className="text-xs font-semibold text-[#543324] mb-2">
                    Batalkan Pesanan (Wajib Alasan)
                  </p>
                  {actionError && (
                    <p className="text-xs text-rose-700 mb-2">{actionError}</p>
                  )}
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
