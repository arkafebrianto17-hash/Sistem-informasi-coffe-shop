import { useEffect, useState } from 'react';
import { Calendar, Download, Printer, Receipt, TrendingUp, Wallet } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { SalesBarChart } from '../components/SalesChart';
import { apiRequest } from '../lib/api';
import { formatDateTime, formatRupiah } from '../utils/format';

export default function LaporanPage() {
  const [period, setPeriod] = useState('mingguan'); // 'harian' | 'mingguan' | 'bulanan'
  const [tanggal, setTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadReport() {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ period });
      if (period === 'harian') params.set('tanggal', tanggal);
      const res = await apiRequest(`/api/laporan/penjualan?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport();
  }, [period, tanggal]);

  function exportCSV() {
    if (!data?.transactions?.length) return;
    const headers = ['Kode Transaksi', 'Kode Pesanan', 'Tanggal', 'Tipe', 'Meja', 'Metode', 'Total'];
    const rows = data.transactions.map((t) => [
      t.kode_transaksi,
      t.kode_pesanan,
      new Date(t.tanggal_transaksi).toISOString(),
      t.tipe_pesanan,
      t.nomor_meja || '-',
      t.metode_pembayaran,
      t.total,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan-Penjualan-BIANCONERO-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const summary = data?.summary || {};

  return (
    <AppLayout
      title="Laporan Penjualan"
      subtitle="Rekapitulasi transaksi penjualan harian, mingguan, bulanan, dan per menu"
      headerActions={
        <div className="flex gap-2 no-print">
          <button
            onClick={exportCSV}
            disabled={!data?.transactions?.length}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2CCB5] bg-[#F7EFE5] hover:bg-[#EFE1D1] text-xs font-semibold disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6D1D26] hover:bg-[#58151D] text-white text-xs font-semibold shadow-sm"
          >
            <Printer className="w-4 h-4" /> Export PDF / Cetak
          </button>
        </div>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex gap-2">
          {[
            { key: 'harian', label: 'Harian' },
            { key: 'mingguan', label: '7 Hari Terakhir' },
            { key: 'bulanan', label: 'Bulan Ini' },
          ].map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                period === p.key
                  ? 'bg-[#6D1D26] text-white'
                  : 'bg-[#F7EFE5] text-[#543324] hover:bg-[#EFE1D1]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {period === 'harian' && (
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#6D1D26]" />
            <input
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#E2CCB5] bg-white text-sm"
            />
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#6D1D26] text-white flex items-center justify-center">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-[#7A5B47]">Total Penjualan</p>
            <p className="text-2xl font-extrabold text-[#2B1810]">
              {loading ? '...' : formatRupiah(summary.total_penjualan)}
            </p>
          </div>
        </div>

        <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EFE1D1] text-[#6D1D26] flex items-center justify-center">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-[#7A5B47]">Total Transaksi</p>
            <p className="text-2xl font-extrabold text-[#2B1810]">
              {loading ? '...' : summary.total_transaksi || 0}
            </p>
          </div>
        </div>

        <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#2B1810] text-white flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-[#7A5B47]">Rata-rata / Transaksi</p>
            <p className="text-2xl font-extrabold text-[#2B1810]">
              {loading ? '...' : formatRupiah(Math.round(summary.rata_rata || 0))}
            </p>
          </div>
        </div>
      </div>

      {/* Chart + Payment Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-8 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-base text-[#2B1810] border-l-4 border-[#6D1D26] pl-2.5 mb-2">
            Grafik Penjualan
          </h3>
          <SalesBarChart data={data?.chart || []} />
        </div>

        <div className="lg:col-span-4 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-base text-[#2B1810] border-l-4 border-[#6D1D26] pl-2.5 mb-4">
            Rekap Metode Pembayaran
          </h3>
          <div className="space-y-3">
            {(data?.byMethod || []).map((m) => (
              <div
                key={m.metode_pembayaran}
                className="p-3.5 rounded-xl bg-[#F7EFE5] border border-[#E2CCB5] flex items-center justify-between"
              >
                <div>
                  <p className="font-bold text-sm text-[#2B1810]">{m.metode_pembayaran}</p>
                  <p className="text-xs text-[#7A5B47]">{m.jumlah} transaksi</p>
                </div>
                <p className="font-extrabold text-[#6D1D26]">{formatRupiah(m.total)}</p>
              </div>
            ))}
            {!(data?.byMethod || []).length && (
              <p className="text-sm text-[#7A5B47] text-center py-6">Belum ada transaksi.</p>
            )}
          </div>
        </div>
      </div>

      {/* Menu Breakdown & Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-base text-[#2B1810] mb-3">Penjualan Per Menu</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F7EFE5] text-[#543324] text-xs uppercase">
                  <th className="py-2 px-2.5 text-left rounded-l-lg">Menu</th>
                  <th className="py-2 px-2.5 text-center">Qty</th>
                  <th className="py-2 px-2.5 text-right rounded-r-lg">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE1D1]">
                {(data?.menuBreakdown || []).map((m) => (
                  <tr key={m.id_menu}>
                    <td className="py-2.5 px-2.5 font-semibold">{m.nama_menu}</td>
                    <td className="py-2.5 px-2.5 text-center font-bold">{m.qty_terjual}</td>
                    <td className="py-2.5 px-2.5 text-right font-bold text-[#6D1D26]">
                      {formatRupiah(m.total_penjualan)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-base text-[#2B1810] mb-3">Detail Transaksi</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F7EFE5] text-[#543324] text-xs uppercase">
                  <th className="py-2 px-2.5 text-left rounded-l-lg">Kode</th>
                  <th className="py-2 px-2.5 text-left">Waktu</th>
                  <th className="py-2 px-2.5 text-left">Tipe</th>
                  <th className="py-2 px-2.5 text-center">Metode</th>
                  <th className="py-2 px-2.5 text-right rounded-r-lg">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE1D1]">
                {(data?.transactions || []).map((t) => (
                  <tr key={t.id_transaksi}>
                    <td className="py-2.5 px-2.5 font-bold">{t.kode_transaksi}</td>
                    <td className="py-2.5 px-2.5 text-[#7A5B47]">
                      {formatDateTime(t.tanggal_transaksi)}
                    </td>
                    <td className="py-2.5 px-2.5">
                      {t.tipe_pesanan} {t.nomor_meja ? `(${t.nomor_meja})` : ''}
                    </td>
                    <td className="py-2.5 px-2.5 text-center">{t.metode_pembayaran}</td>
                    <td className="py-2.5 px-2.5 text-right font-bold">{formatRupiah(t.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
