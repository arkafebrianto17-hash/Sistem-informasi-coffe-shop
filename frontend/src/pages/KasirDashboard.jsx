import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, FileText, Table2, Utensils } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatRupiah, formatTime } from '../utils/format';

export default function KasirDashboard() {
  const { user } = useAuth();
  const [tables, setTables] = useState([]);
  const [unpaidOrders, setUnpaidOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tableError, setTableError] = useState('');
  const [updatingTableId, setUpdatingTableId] = useState(null);

  async function loadData() {
    try {
      setLoading(true);
      const [mejaRes, orderRes] = await Promise.all([
        apiRequest('/api/meja'),
        apiRequest('/api/pesanan?unpaid=true'),
      ]);
      setTables(mejaRes);
      setUnpaidOrders(orderRes);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function toggleTableStatus(table) {
    const nextStatus = table.status_meja === 'Tersedia' ? 'Terisi' : 'Tersedia';
    setTableError('');
    setUpdatingTableId(table.id_meja);

    try {
      await apiRequest(`/api/meja/${table.id_meja}/status`, {
        method: 'PATCH',
        body: { status_meja: nextStatus },
      });
      setTables((current) =>
        current.map((item) =>
          item.id_meja === table.id_meja ? { ...item, status_meja: nextStatus } : item
        )
      );
    } catch (err) {
      setTableError(err.message || 'Gagal mengubah status meja.');
    } finally {
      setUpdatingTableId(null);
    }
  }

  const quickActions = [
    {
      to: '/pesanan',
      title: 'Buat Pesanan',
      desc: 'Dine-In atau Takeaway',
      icon: Utensils,
      bg: 'bg-[#6D1D26] text-white',
    },
    {
      to: '/meja',
      title: 'Cek Meja',
      desc: 'Status & QR Code meja',
      icon: Table2,
      bg: 'bg-[#F0E1D1] text-[#2B1810]',
    },
    {
      to: '/pembayaran',
      title: 'Proses Pembayaran',
      desc: `${unpaidOrders.length} pesanan menunggu bayar`,
      icon: CreditCard,
      bg: 'bg-[#6D1D26] text-white',
    },
    {
      to: '/laporan',
      title: 'Riwayat Transaksi',
      desc: 'Laporan harian & cetak',
      icon: FileText,
      bg: 'bg-[#F0E1D1] text-[#2B1810]',
    },
  ];

  return (
    <AppLayout
      title="Dashboard Kasir"
      subtitle="Siap melayani pesanan dan pembayaran pelanggan BIANCONERO hari ini"
    >
      <div className="mb-6">
        <h3 className="text-xl sm:text-2xl font-extrabold text-[#2B1810]">
          Halo, {user?.nama || 'Kasir'}!
        </h3>
        <p className="text-sm text-[#7A5B47]">
          Pilih menu cepat di bawah ini untuk memproses pesanan dan transaksi.
        </p>
      </div>

      {/* 4 Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <Link
              key={act.to}
              to={act.to}
              className={`${act.bg} rounded-2xl p-5 shadow-md hover:scale-[1.01] transition-transform flex flex-col justify-between min-h-[132px] border border-[#E2CCB5]/50`}
            >
              <Icon className="w-8 h-8 opacity-90" />
              <div className="mt-4">
                <p className="font-extrabold text-base">{act.title}</p>
                <p className="text-xs opacity-80 mt-0.5">{act.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Status Meja */}
        <div className="xl:col-span-7 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
          {tableError && (
            <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {tableError}
            </div>
          )}
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-bold text-base text-[#2B1810] border-l-4 border-[#6D1D26] pl-2.5">
              Status Meja
            </h4>
            <Link to="/meja" className="text-xs font-semibold text-[#6D1D26] hover:underline">
              Lihat Semua →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {tables.map((mj) => {
              const terisi = mj.status_meja === 'Terisi';
              return (
                <div
                  key={mj.id_meja}
                  className={`p-3 rounded-xl border text-center ${
                    terisi ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-200'
                  }`}
                >
                  <Table2
                    className={`w-6 h-6 mx-auto mb-1 ${
                      terisi ? 'text-[#6D1D26]' : 'text-emerald-700'
                    }`}
                  />
                  <p className="font-bold text-sm">{mj.nomor_meja}</p>
                  <span
                    className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white ${
                      terisi ? 'bg-[#6D1D26]' : 'bg-emerald-600'
                    }`}
                  >
                    {mj.status_meja}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleTableStatus(mj)}
                    disabled={updatingTableId !== null}
                    aria-label={`Tandai ${mj.nomor_meja} ${terisi ? 'tersedia' : 'terisi'}`}
                    className={`mt-2 w-full rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors disabled:cursor-wait disabled:opacity-60 ${
                      terisi
                        ? 'border border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-100'
                        : 'border border-[#6D1D26]/20 bg-white text-[#6D1D26] hover:bg-[#F7EFE5]'
                    }`}
                  >
                    {updatingTableId === mj.id_meja
                      ? 'Menyimpan…'
                      : terisi
                        ? 'Tandai Tersedia'
                        : 'Tandai Terisi'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pesanan Menunggu Pembayaran + Visual Coffee Banner */}
        <div className="xl:col-span-5 space-y-5">
          <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-bold text-base text-[#2B1810]">Tagihan Belum Dibayar</h4>
              <Link to="/pembayaran" className="text-xs font-semibold text-[#6D1D26] hover:underline">
                Ke Pembayaran →
              </Link>
            </div>
            <div className="space-y-2.5 max-h-60 overflow-y-auto">
              {unpaidOrders.map((o) => (
                <div
                  key={o.id_pesanan}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#F7EFE5] border border-[#E2CCB5]"
                >
                  <div>
                    <p className="font-bold text-sm text-[#2B1810]">
                      {o.kode_pesanan} • {o.nomor_meja || o.tipe_pesanan}
                    </p>
                    <p className="text-xs text-[#7A5B47]">
                      {formatTime(o.tanggal_pesanan)} • {o.items.length} item
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-sm text-[#6D1D26]">
                      {formatRupiah(o.total)}
                    </p>
                    <Link
                      to={`/pembayaran?pesanan=${o.id_pesanan}`}
                      className="inline-block mt-1 px-2.5 py-0.5 rounded-lg bg-[#6D1D26] text-white text-[11px] font-semibold"
                    >
                      Bayar
                    </Link>
                  </div>
                </div>
              ))}
              {!loading && unpaidOrders.length === 0 && (
                <p className="text-sm text-[#7A5B47] text-center py-4">
                  Semua pesanan aktif sudah dibayar.
                </p>
              )}
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-[#E2CCB5] shadow-sm h-40">
            <img
              src="/assets/coffee-beans-cup.png"
              alt="Kopi BIANCONERO"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1D0F0A]/90 via-[#1D0F0A]/30 to-transparent flex flex-col justify-end p-4 text-white">
              <p className="font-display italic text-lg">Enjoy your Coffee!</p>
              <p className="text-xs text-[#EBDCCB]">Budaya Ngopi tanpa Alkohol, tanpa Narkoba</p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
