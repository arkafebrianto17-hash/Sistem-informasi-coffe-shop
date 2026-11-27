import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Banknote, CheckCircle2, Printer, QrCode, Search } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import AppLayout from '../components/AppLayout';
import MenuThumb from '../components/MenuThumb';
import { apiRequest } from '../lib/api';
import { formatDateTime, formatRupiah } from '../utils/format';

export default function PembayaranPage() {
  const [searchParams] = useSearchParams();
  const initialOrderId = searchParams.get('pesanan') || '';

  const [unpaidOrders, setUnpaidOrders] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState(initialOrderId);
  const [metode, setMetode] = useState('Tunai');
  const [uangDiterima, setUangDiterima] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [searchTrx, setSearchTrx] = useState('');
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  async function loadData() {
    try {
      const [unpaidRes, trxRes] = await Promise.all([
        apiRequest('/api/pesanan?unpaid=true'),
        apiRequest(`/api/transaksi${searchTrx ? `?q=${encodeURIComponent(searchTrx)}` : ''}`),
      ]);
      setUnpaidOrders(unpaidRes);
      setTransactions(trxRes);

      if (!selectedOrderId && unpaidRes.length > 0) {
        setSelectedOrderId(String(unpaidRes[0].id_pesanan));
      } else if (
        selectedOrderId &&
        unpaidRes.length > 0 &&
        !unpaidRes.some((o) => String(o.id_pesanan) === String(selectedOrderId))
      ) {
        // Keep if just paid, otherwise select first
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadData();
  }, [searchTrx]);

  const currentOrder = unpaidOrders.find(
    (o) => String(o.id_pesanan) === String(selectedOrderId)
  );

  const totalBayar = currentOrder ? Number(currentOrder.total) : 0;
  const nominalNum = Number(uangDiterima || 0);
  const kembalian = metode === 'Tunai' ? Math.max(nominalNum - totalBayar, 0) : 0;

  async function handlePay() {
    if (!currentOrder) return;
    setError('');

    if (metode === 'Tunai' && (Number.isNaN(nominalNum) || nominalNum < totalBayar)) {
      setError('Nominal uang tunai diterima kurang dari total pembayaran.');
      return;
    }

    setProcessing(true);
    try {
      const res = await apiRequest('/api/transaksi', {
        method: 'POST',
        body: {
          id_pesanan: currentOrder.id_pesanan,
          metode_pembayaran: metode,
          uang_diterima: metode === 'Tunai' ? nominalNum : totalBayar,
        },
      });
      setReceipt(res);
      setUangDiterima('');
      setSelectedOrderId('');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <AppLayout
      title="Pembayaran & Kasir"
      subtitle="Proses pembayaran Tunai atau QRIS serta cetak struk transaksi BIANCONERO"
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm no-print">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* Left: Payment Processing */}
        <div className="lg:col-span-7 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 sm:p-6 shadow-sm no-print">
          <h3 className="font-bold text-base text-[#2B1810] border-l-4 border-[#6D1D26] pl-2.5 mb-4">
            Pilih Pesanan Belum Dibayar
          </h3>

          <select
            value={selectedOrderId}
            onChange={(e) => {
              setSelectedOrderId(e.target.value);
              setReceipt(null);
              setError('');
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2CCB5] bg-white text-sm font-semibold mb-4"
          >
            <option value="">-- Pilih Pesanan ({unpaidOrders.length} menunggu bayar) --</option>
            {unpaidOrders.map((o) => (
              <option key={o.id_pesanan} value={o.id_pesanan}>
                {o.kode_pesanan} — {o.nomor_meja || o.tipe_pesanan} — {formatRupiah(o.total)}
              </option>
            ))}
          </select>

          {currentOrder ? (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-[#F7EFE5] border border-[#E2CCB5] space-y-2">
                <div className="flex justify-between text-xs text-[#7A5B47]">
                  <span>
                    {currentOrder.kode_pesanan} • {currentOrder.tipe_pesanan}{' '}
                    {currentOrder.nomor_meja || ''}
                  </span>
                  <span>{formatDateTime(currentOrder.tanggal_pesanan)}</span>
                </div>
                <div className="divide-y divide-[#E2CCB5]">
                  {currentOrder.items.map((it) => (
                    <div key={it.id_detail} className="py-1.5 flex items-center justify-between gap-2 text-sm">
                      <span className="flex items-center gap-2 min-w-0">
                        <MenuThumb item={it} size="sm" />
                        <span className="truncate"><strong>{it.jumlah}x</strong> {it.nama_menu}</span>
                      </span>
                      <span className="font-semibold">{formatRupiah(it.subtotal)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-[#E2CCB5] flex items-center justify-between">
                  <span className="font-bold text-sm">Total Pembayaran</span>
                  <span className="text-2xl font-extrabold text-[#6D1D26]">
                    {formatRupiah(totalBayar)}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#543324] mb-2">
                  Metode Pembayaran
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMetode('Tunai')}
                    className={`p-3.5 rounded-xl border-2 flex items-center justify-center gap-2 font-bold text-sm transition ${
                      metode === 'Tunai'
                        ? 'border-[#6D1D26] bg-[#6D1D26]/10 text-[#6D1D26]'
                        : 'border-[#E2CCB5] bg-white text-[#543324]'
                    }`}
                  >
                    <Banknote className="w-5 h-5" /> Tunai
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetode('QRIS')}
                    className={`p-3.5 rounded-xl border-2 flex items-center justify-center gap-2 font-bold text-sm transition ${
                      metode === 'QRIS'
                        ? 'border-[#6D1D26] bg-[#6D1D26]/10 text-[#6D1D26]'
                        : 'border-[#E2CCB5] bg-white text-[#543324]'
                    }`}
                  >
                    <QrCode className="w-5 h-5" /> QRIS
                  </button>
                </div>
              </div>

              {metode === 'Tunai' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#543324] mb-1">
                      Uang Diterima (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={uangDiterima}
                      onChange={(e) => setUangDiterima(e.target.value)}
                      placeholder="Masukkan nominal tunai..."
                      className="w-full px-4 py-2.5 rounded-xl border border-[#E2CCB5] bg-white text-base font-bold"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[totalBayar, 50000, 100000].map((nom, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setUangDiterima(String(nom))}
                        className="px-3 py-1.5 rounded-lg bg-[#EFE1D1] hover:bg-[#E2CCB5] text-xs font-bold text-[#2B1810]"
                      >
                        {idx === 0 ? `Uang Pas (${formatRupiah(nom)})` : formatRupiah(nom)}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between items-center p-3 rounded-xl bg-white border border-[#E2CCB5]">
                    <span className="text-xs font-semibold text-[#7A5B47]">Kembalian</span>
                    <span className="text-lg font-extrabold text-emerald-700">
                      {formatRupiah(kembalian)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-white border border-[#E2CCB5] text-center space-y-2">
                  <p className="text-xs font-bold text-[#2B1810]">
                    Scan QRIS BIANCONERO Coffee Corner
                  </p>
                  <div className="inline-block p-3 bg-white border border-[#E2CCB5] rounded-xl">
                    <QRCodeCanvas
                      value={`QRIS:BIANCONERO-COFFEE-CORNER:${currentOrder.kode_pesanan}:${totalBayar}`}
                      size={150}
                    />
                  </div>
                  <p className="text-xs text-[#7A5B47]">
                    Nominal Tagihan: <strong className="text-[#6D1D26]">{formatRupiah(totalBayar)}</strong>
                  </p>
                </div>
              )}

              <button
                type="button"
                disabled={processing}
                onClick={handlePay}
                className="w-full py-3.5 rounded-xl bg-[#6D1D26] hover:bg-[#58151D] text-white font-bold text-sm shadow-lg disabled:opacity-50"
              >
                {processing ? 'Memproses...' : 'Proses Pembayaran & Konfirmasi Lunas'}
              </button>
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-[#7A5B47]">
              Tidak ada pesanan terpilih atau semua pesanan sudah lunas.
            </div>
          )}
        </div>

        {/* Right: Receipt / Success Card */}
        <div className="lg:col-span-5 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-6 shadow-sm flex flex-col justify-center">
          {receipt ? (
            <div className="space-y-4">
              <div className="text-center no-print">
                <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto mb-2" />
                <h4 className="text-xl font-extrabold text-[#2B1810]">Pembayaran Berhasil!</h4>
                <p className="text-xs text-[#7A5B47]">{receipt.kode_transaksi}</p>
              </div>

              {/* Printable Struk */}
              <div className="bg-white border border-dashed border-[#B49279] rounded-xl p-4 text-xs font-mono space-y-2">
                <div className="text-center border-b border-dashed border-stone-300 pb-2">
                  <p className="font-bold text-sm">BIANCONERO COFFEE CORNER</p>
                  <p>Budaya Ngopi tanpa Alkohol, tanpa Narkoba</p>
                  <p>Jl. Palapa PLUT Oebobo, Kota Kupang</p>
                </div>
                <div className="space-y-0.5 border-b border-dashed border-stone-300 pb-2">
                  <p>No. Trx : {receipt.kode_transaksi}</p>
                  <p>Pesanan : {receipt.kode_pesanan} ({receipt.nomor_meja || receipt.tipe_pesanan})</p>
                  <p>Tanggal : {formatDateTime(receipt.tanggal_transaksi)}</p>
                  <p>Kasir   : {receipt.kasir}</p>
                </div>
                <div className="space-y-1 border-b border-dashed border-stone-300 pb-2">
                  {receipt.items.map((it) => (
                    <div key={it.id_detail} className="flex justify-between">
                      <span>
                        {it.jumlah}x {it.nama_menu}
                      </span>
                      <span>{formatRupiah(it.subtotal)}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-0.5 pt-1">
                  <div className="flex justify-between font-bold text-sm">
                    <span>TOTAL</span>
                    <span>{formatRupiah(receipt.total)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Metode</span>
                    <span>{receipt.metode_pembayaran}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Bayar</span>
                    <span>{formatRupiah(receipt.uang_diterima)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Kembalian</span>
                    <span>{formatRupiah(receipt.kembalian)}</span>
                  </div>
                </div>
                <p className="text-center pt-2 text-[11px]">Terima kasih atas kunjungan Anda!</p>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="w-full py-2.5 rounded-xl bg-[#EFE1D1] hover:bg-[#E2CCB5] text-[#2B1810] font-bold text-sm flex items-center justify-center gap-2 no-print"
              >
                <Printer className="w-4 h-4" /> Cetak Struk
              </button>
            </div>
          ) : (
            <div className="text-center py-10 text-[#7A5B47] space-y-2 no-print">
              <Printer className="w-10 h-10 mx-auto opacity-40" />
              <p className="text-sm font-semibold">Struk Pembayaran</p>
              <p className="text-xs">
                Struk transaksi akan muncul di sini setelah pembayaran diproses.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Riwayat Transaksi */}
      <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h3 className="font-bold text-base text-[#2B1810] border-l-4 border-[#6D1D26] pl-2.5">
            Riwayat Transaksi
          </h3>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#8B6A55] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTrx}
              onChange={(e) => setSearchTrx(e.target.value)}
              placeholder="Cari kode transaksi / meja..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F7EFE5] text-[#543324] text-xs uppercase">
                <th className="py-2.5 px-3 text-left rounded-l-lg">Kode Transaksi</th>
                <th className="py-2.5 px-3 text-left">Pesanan</th>
                <th className="py-2.5 px-3 text-left">Tanggal</th>
                <th className="py-2.5 px-3 text-center">Metode</th>
                <th className="py-2.5 px-3 text-right">Total</th>
                <th className="py-2.5 px-3 text-center rounded-r-lg">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE1D1]">
              {transactions.map((t) => (
                <tr key={t.id_transaksi} className="hover:bg-[#F7EFE5]/60">
                  <td className="py-3 px-3 font-bold">{t.kode_transaksi}</td>
                  <td className="py-3 px-3 text-xs">
                    {t.kode_pesanan} ({t.nomor_meja || t.tipe_pesanan})
                  </td>
                  <td className="py-3 px-3 text-xs text-[#7A5B47]">
                    {formatDateTime(t.tanggal_transaksi)}
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-xs">
                    {t.metode_pembayaran}
                  </td>
                  <td className="py-3 px-3 text-right font-bold">{formatRupiah(t.total)}</td>
                  <td className="py-3 px-3 text-center">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                      {t.status_pembayaran}
                    </span>
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-6 text-center text-[#7A5B47]">
                    Belum ada transaksi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
