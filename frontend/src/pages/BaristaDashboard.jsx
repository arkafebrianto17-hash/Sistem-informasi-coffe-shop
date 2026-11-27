import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Coffee, RefreshCw } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import MenuThumb from '../components/MenuThumb';
import { apiRequest } from '../lib/api';
import { formatTime, getStatusBadgeClass } from '../utils/format';

export default function BaristaDashboard() {
  const [orders, setOrders] = useState([]);
  const [filterStatus, setFilterStatus] = useState('AKTIF'); // 'AKTIF' | 'Selesai'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  async function loadOrders() {
    try {
      setError('');
      const res = await apiRequest('/api/pesanan');
      setOrders(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  async function updateStatus(idPesanan, nextStatus) {
    try {
      setUpdatingId(idPesanan);
      await apiRequest(`/api/pesanan/${idPesanan}/status`, {
        method: 'PATCH',
        body: { status_pesanan: nextStatus },
      });
      await loadOrders();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  const menungguCount = orders.filter((o) => o.status_pesanan === 'Menunggu').length;
  const diprosesCount = orders.filter((o) => o.status_pesanan === 'Diproses').length;
  const selesaiTodayCount = orders.filter((o) => {
    if (o.status_pesanan !== 'Selesai') return false;
    const d = new Date(o.tanggal_pesanan);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  }).length;

  const displayedOrders =
    filterStatus === 'AKTIF'
      ? orders.filter((o) => ['Menunggu', 'Diproses'].includes(o.status_pesanan))
      : orders.filter((o) => o.status_pesanan === 'Selesai');

  return (
    <AppLayout
      title="Dashboard Barista"
      subtitle="Pantau pesanan masuk dan perbarui status penyajian minuman & snack"
      headerActions={
        <button
          onClick={loadOrders}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2CCB5] bg-[#F7EFE5] hover:bg-[#EFE1D1] text-xs font-semibold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Muat Ulang</span>
        </button>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Stats + Queue */}
        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#7A5B47]">Menunggu</p>
                <p className="text-2xl font-extrabold text-[#2B1810]">{menungguCount}</p>
              </div>
            </div>

            <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#6D1D26] text-white flex items-center justify-center">
                <Coffee className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#7A5B47]">Dalam Proses</p>
                <p className="text-2xl font-extrabold text-[#2B1810]">{diprosesCount}</p>
              </div>
            </div>

            <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#7A5B47]">Selesai Hari Ini</p>
                <p className="text-2xl font-extrabold text-[#2B1810]">{selesaiTodayCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="font-bold text-base text-[#2B1810] border-l-4 border-[#6D1D26] pl-2.5">
                Daftar Pesanan Barista
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setFilterStatus('AKTIF')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    filterStatus === 'AKTIF'
                      ? 'bg-[#6D1D26] text-white'
                      : 'bg-[#F7EFE5] text-[#543324]'
                  }`}
                >
                  Antrean Aktif ({menungguCount + diprosesCount})
                </button>
                <button
                  onClick={() => setFilterStatus('Selesai')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    filterStatus === 'Selesai'
                      ? 'bg-[#6D1D26] text-white'
                      : 'bg-[#F7EFE5] text-[#543324]'
                  }`}
                >
                  Riwayat Selesai
                </button>
              </div>
            </div>

            {loading ? (
              <p className="text-center py-8 text-sm text-[#7A5B47]">Memuat antrean pesanan...</p>
            ) : displayedOrders.length === 0 ? (
              <p className="text-center py-8 text-sm text-[#7A5B47]">
                Tidak ada pesanan dalam daftar ini.
              </p>
            ) : (
              <div className="space-y-3">
                {displayedOrders.map((o) => (
                  <div
                    key={o.id_pesanan}
                    className="p-4 rounded-2xl bg-[#F7EFE5] border border-[#E2CCB5] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-base text-[#2B1810]">
                          {o.kode_pesanan}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#2B1810] text-white">
                          {o.nomor_meja || o.tipe_pesanan}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadgeClass(
                            o.status_pesanan
                          )}`}
                        >
                          {o.status_pesanan}
                        </span>
                        <span className="text-xs text-[#7A5B47]">
                          • {formatTime(o.tanggal_pesanan)}
                        </span>
                      </div>

                      <ul className="text-sm text-[#2B1810] space-y-0.5 pl-1">
                        {o.items.map((it) => (
                          <li key={it.id_detail} className="flex items-center gap-2">
                            <MenuThumb item={it} size="sm" />
                            <span>
                              <span className="font-bold text-[#6D1D26]">{it.jumlah}x</span>{' '}
                              {it.nama_menu}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {o.catatan && (
                        <p className="text-xs text-amber-900 bg-amber-100/70 px-2.5 py-1 rounded-lg inline-block">
                          Catatan: {o.catatan}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
                      {o.status_pesanan === 'Menunggu' && (
                        <button
                          disabled={updatingId === o.id_pesanan}
                          onClick={() => updateStatus(o.id_pesanan, 'Diproses')}
                          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm disabled:opacity-50"
                        >
                          Mulai Proses
                        </button>
                      )}
                      {['Menunggu', 'Diproses'].includes(o.status_pesanan) && (
                        <button
                          disabled={updatingId === o.id_pesanan}
                          onClick={() => updateStatus(o.id_pesanan, 'Selesai')}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm disabled:opacity-50"
                        >
                          Tandai Selesai
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Authentic Coffee Corner Card (NO AI barista photo!) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl overflow-hidden shadow-sm">
            <img
              src="/assets/coffee-beans-cup.png"
              alt="Biji Kopi dan Cangkir BIANCONERO"
              className="w-full h-56 object-cover"
            />
            <div className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <img
                  src="/assets/logo-bianconero.png"
                  alt="Logo BIANCONERO"
                  className="w-12 h-12 rounded-full object-contain bg-[#2B1810] p-1"
                />
                <div>
                  <h4 className="font-extrabold text-base text-[#2B1810]">
                    BIANCONERO Coffee Corner
                  </h4>
                  <p className="text-xs italic text-[#7A5B47]">
                    Budaya Ngopi tanpa Alkohol, tanpa Narkoba
                  </p>
                </div>
              </div>
              <p className="text-xs text-[#543324] leading-relaxed">
                Pastikan setiap pesanan dicek detail item serta catatannya (panas/es, tingkat gula)
                sebelum status diubah menjadi <strong>Selesai</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
