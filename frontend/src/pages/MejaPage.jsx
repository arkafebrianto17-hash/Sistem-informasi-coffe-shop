import { useEffect, useRef, useState } from 'react';
import { Download, Pencil, Plus, Printer, Search, Table2, Trash2, X } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

export default function MejaPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [tables, setTables] = useState([]);
  const [selected, setSelected] = useState(null);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ nomor_meja: '', qr_code: '', status_meja: 'Tersedia' });
  const [formError, setFormError] = useState('');
  const qrContainerRef = useRef(null);

  async function loadTables() {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (statusFilter) params.set('status_meja', statusFilter);
      const res = await apiRequest(`/api/meja?${params.toString()}`);
      setTables(res);
      if (res.length > 0 && (!selected || !res.some((r) => r.id_meja === selected.id_meja))) {
        setSelected(res[0]);
      } else if (selected) {
        const updated = res.find((r) => r.id_meja === selected.id_meja);
        if (updated) setSelected(updated);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadTables();
  }, [q, statusFilter]);

  async function toggleStatus(mj) {
    try {
      setError('');
      const next = mj.status_meja === 'Tersedia' ? 'Terisi' : 'Tersedia';
      await apiRequest(`/api/meja/${mj.id_meja}/status`, {
        method: 'PATCH',
        body: { status_meja: next },
      });
      loadTables();
    } catch (err) {
      setError(err.message);
    }
  }

  function openAdd() {
    setEditing(null);
    setForm({ nomor_meja: '', qr_code: '', status_meja: 'Tersedia' });
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(mj) {
    setEditing(mj);
    setForm({
      nomor_meja: mj.nomor_meja,
      qr_code: mj.qr_code,
      status_meja: mj.status_meja,
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError('');
    if (!form.nomor_meja.trim()) {
      setFormError('Nomor meja wajib diisi.');
      return;
    }

    try {
      if (editing) {
        await apiRequest(`/api/meja/${editing.id_meja}`, { method: 'PUT', body: form });
      } else {
        await apiRequest('/api/meja', { method: 'POST', body: form });
      }
      setModalOpen(false);
      loadTables();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function handleDelete(mj) {
    if (!window.confirm(`Hapus ${mj.nomor_meja}?`)) return;
    try {
      setError('');
      await apiRequest(`/api/meja/${mj.id_meja}`, { method: 'DELETE' });
      if (selected?.id_meja === mj.id_meja) setSelected(null);
      loadTables();
    } catch (err) {
      setError(err.message);
    }
  }

  function downloadQR() {
    if (!selected || !qrContainerRef.current) return;
    const canvas = qrContainerRef.current.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `QR-${selected.nomor_meja.replace(/\s+/g, '-')}.png`;
    a.click();
  }

  const qrUrl = selected
    ? `${window.location.origin}/pelanggan?qr=${encodeURIComponent(selected.qr_code)}`
    : '';

  return (
    <AppLayout
      title="Pengelolaan Meja"
      subtitle="Pantau ketersediaan meja, ubah status, dan unduh QR Code pemesanan meja"
      headerActions={
        isAdmin && (
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6D1D26] hover:bg-[#58151D] text-white text-xs sm:text-sm font-semibold shadow-sm no-print"
          >
            <Plus className="w-4 h-4" /> Tambah Meja
          </button>
        )
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm no-print">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Table Grid */}
        <div className="lg:col-span-8 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm no-print">
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8B6A55] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari nomor meja..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
            >
              <option value="">Semua Status</option>
              <option value="Tersedia">Tersedia</option>
              <option value="Terisi">Terisi</option>
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {tables.map((mj) => {
              const terisi = mj.status_meja === 'Terisi';
              const isSelected = selected?.id_meja === mj.id_meja;
              return (
                <div
                  key={mj.id_meja}
                  onClick={() => setSelected(mj)}
                  className={`cursor-pointer rounded-2xl p-4 border-2 transition flex flex-col items-center text-center ${
                    isSelected ? 'ring-2 ring-[#6D1D26] ring-offset-2' : ''
                  } ${
                    terisi
                      ? 'bg-rose-50/70 border-rose-200'
                      : 'bg-emerald-50/70 border-emerald-200'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-2 ${
                      terisi ? 'bg-[#6D1D26]/15 text-[#6D1D26]' : 'bg-emerald-600/15 text-emerald-700'
                    }`}
                  >
                    <Table2 className="w-6 h-6" />
                  </div>
                  <p className="font-extrabold text-sm text-[#2B1810]">{mj.nomor_meja}</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleStatus(mj);
                    }}
                    title="Klik untuk ubah status meja"
                    className={`mt-2 px-3 py-0.5 rounded-full text-[11px] font-bold text-white shadow-sm ${
                      terisi ? 'bg-[#6D1D26] hover:bg-[#58151D]' : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {mj.status_meja}
                  </button>

                  {isAdmin && (
                    <div
                      className="flex gap-1.5 mt-3 pt-2 border-t border-black/10 w-full justify-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => openEdit(mj)}
                        className="p-1.5 rounded-lg bg-white border border-[#E2CCB5] text-amber-700 hover:bg-amber-50"
                        title="Edit Meja"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(mj)}
                        className="p-1.5 rounded-lg bg-white border border-[#E2CCB5] text-rose-700 hover:bg-rose-50"
                        title="Hapus Meja"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: QR Preview */}
        <div className="lg:col-span-4 bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-6 shadow-sm flex flex-col items-center text-center">
          {selected ? (
            <>
              <img
                src="/assets/logo-bianconero.png"
                alt="Logo BIANCONERO"
                className="w-14 h-14 rounded-full object-contain bg-[#2B1810] p-1 mb-2"
              />
              <h4 className="font-extrabold text-lg text-[#2B1810]">
                QR Code {selected.nomor_meja}
              </h4>
              <p className="text-xs text-[#7A5B47] mb-4">
                Pelanggan dapat memindai QR ini untuk langsung memesan ke {selected.nomor_meja}.
              </p>

              <div
                ref={qrContainerRef}
                className="p-4 bg-white border-2 border-[#E2CCB5] rounded-2xl shadow-inner mb-3"
              >
                <QRCodeCanvas value={qrUrl} size={190} includeMargin />
              </div>

              <p className="text-[11px] font-mono text-[#7A5B47] bg-[#F7EFE5] px-3 py-1 rounded-lg mb-4 break-all">
                {selected.qr_code}
              </p>

              <div className="w-full space-y-2 no-print">
                <button
                  onClick={downloadQR}
                  className="w-full py-2.5 rounded-xl bg-[#6D1D26] hover:bg-[#58151D] text-white text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" /> Download QR
                </button>
                <button
                  onClick={() => window.print()}
                  className="w-full py-2.5 rounded-xl bg-[#EFE1D1] hover:bg-[#E2CCB5] text-[#2B1810] text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" /> Cetak QR Meja
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#7A5B47] py-10">Pilih meja untuk melihat QR Code.</p>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 no-print">
          <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2CCB5] pb-3 mb-4">
              <h4 className="font-extrabold text-lg">
                {editing ? 'Edit Meja' : 'Tambah Meja Baru'}
              </h4>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-lg hover:bg-[#EFE1D1]">
                <X className="w-5 h-5" />
              </button>
            </div>
            {formError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {formError}
              </div>
            )}
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Nomor Meja</label>
                <input
                  type="text"
                  value={form.nomor_meja}
                  onChange={(e) => setForm({ ...form, nomor_meja: e.target.value })}
                  placeholder="Contoh: Meja 09"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Kode QR (kosongkan untuk otomatis)
                </label>
                <input
                  type="text"
                  value={form.qr_code}
                  onChange={(e) => setForm({ ...form, qr_code: e.target.value })}
                  placeholder="BIANCONERO-MEJA-09"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status Meja</label>
                <select
                  value={form.status_meja}
                  onChange={(e) => setForm({ ...form, status_meja: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                >
                  <option value="Tersedia">Tersedia</option>
                  <option value="Terisi">Terisi</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E2CCB5] text-sm font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#6D1D26] text-white text-sm font-semibold"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
