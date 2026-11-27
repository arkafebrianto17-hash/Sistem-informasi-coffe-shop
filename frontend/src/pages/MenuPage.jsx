import { useEffect, useState } from 'react';
import { BookOpen, Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import MenuThumb from '../components/MenuThumb';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatRupiah, getStatusBadgeClass } from '../utils/format';

const CATEGORIES = [
  'Bianconero Coffee',
  'Black Coffee',
  'Non Coffee',
  'Bianco Snack',
];

const EMPTY_FORM = {
  nama_menu: '',
  kategori: 'Bianconero Coffee',
  harga_jual: '',
  status_menu: 'Aktif',
};

export default function MenuPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [menus, setMenus] = useState([]);
  const [q, setQ] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [refModalOpen, setRefModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadMenus() {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (kategoriFilter) params.set('kategori', kategoriFilter);
      if (statusFilter) params.set('status_menu', statusFilter);
      const res = await apiRequest(`/api/menu?${params.toString()}`);
      setMenus(res);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadMenus();
  }, [q, kategoriFilter, statusFilter]);

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFile(null);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(m) {
    setEditing(m);
    setForm({
      nama_menu: m.nama_menu,
      kategori: m.kategori,
      harga_jual: String(m.harga_jual),
      status_menu: m.status_menu,
    });
    setFile(null);
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError('');
    const harga = Number(form.harga_jual);
    if (!form.nama_menu.trim()) {
      setFormError('Nama menu wajib diisi.');
      return;
    }
    if (Number.isNaN(harga) || harga < 0) {
      setFormError('Harga jual harus berupa angka valid dan tidak boleh negatif.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('nama_menu', form.nama_menu.trim());
      fd.append('kategori', form.kategori);
      fd.append('harga_jual', String(harga));
      fd.append('status_menu', form.status_menu);
      if (file) fd.append('foto', file);

      if (editing) {
        await apiRequest(`/api/menu/${editing.id_menu}`, { method: 'PUT', body: fd });
      } else {
        await apiRequest('/api/menu', { method: 'POST', body: fd });
      }
      setModalOpen(false);
      loadMenus();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(m) {
    if (!window.confirm(`Hapus menu "${m.nama_menu}"?`)) return;
    try {
      setError('');
      await apiRequest(`/api/menu/${m.id_menu}`, { method: 'DELETE' });
      loadMenus();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AppLayout
      title="Pengelolaan Menu"
      subtitle="Daftar menu asli BIANCONERO Coffee Corner beserta kategori dan harga jual"
      headerActions={
        <div className="flex gap-2">
          <button
            onClick={() => setRefModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2CCB5] bg-[#F7EFE5] hover:bg-[#EFE1D1] text-xs font-semibold"
          >
            <BookOpen className="w-4 h-4 text-[#6D1D26]" />
            <span className="hidden sm:inline">Buku Menu Asli</span>
          </button>
          {isAdmin && (
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6D1D26] hover:bg-[#58151D] text-white text-xs sm:text-sm font-semibold shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Menu</span>
            </button>
          )}
        </div>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8B6A55] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama menu..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
            />
          </div>
          <select
            value={kategoriFilter}
            onChange={(e) => setKategoriFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
          >
            <option value="">Semua Kategori</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
          >
            <option value="">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F7EFE5] text-[#543324] text-xs uppercase">
                <th className="py-3 px-3 text-left rounded-l-lg">Foto</th>
                <th className="py-3 px-3 text-left">Nama Menu</th>
                <th className="py-3 px-3 text-left">Kategori</th>
                <th className="py-3 px-3 text-right">Harga</th>
                <th className="py-3 px-3 text-center">Status</th>
                {isAdmin && <th className="py-3 px-3 text-center rounded-r-lg">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE1D1]">
              {menus.map((m) => (
                <tr key={m.id_menu} className="hover:bg-[#F7EFE5]/60">
                  <td className="py-2.5 px-3">
                    <MenuThumb item={m} size="sm" />
                  </td>
                  <td className="py-2.5 px-3 font-bold text-[#2B1810]">{m.nama_menu}</td>
                  <td className="py-2.5 px-3 text-xs text-[#543324]">{m.kategori}</td>
                  <td className="py-2.5 px-3 text-right font-extrabold text-[#6D1D26]">
                    {formatRupiah(m.harga_jual)}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadgeClass(
                        m.status_menu
                      )}`}
                    >
                      {m.status_menu}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="py-2.5 px-3 text-center">
                      <div className="inline-flex gap-2">
                        <button
                          onClick={() => openEdit(m)}
                          className="p-1.5 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200"
                          title="Edit Menu"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(m)}
                          className="p-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200"
                          title="Hapus Menu"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2CCB5] pb-3 mb-4">
              <h4 className="font-extrabold text-lg">
                {editing ? 'Edit Menu' : 'Tambah Menu Baru'}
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
                <label className="block text-xs font-semibold mb-1">Nama Menu</label>
                <input
                  type="text"
                  value={form.nama_menu}
                  onChange={(e) => setForm({ ...form, nama_menu: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Kategori</label>
                <select
                  value={form.kategori}
                  onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Harga Jual (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.harga_jual}
                    onChange={(e) => setForm({ ...form, harga_jual: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={form.status_menu}
                    onChange={(e) => setForm({ ...form, status_menu: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Foto Produk Asli (opsional, JPG/PNG/WEBP maks 3MB)
                </label>
                <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-[#B49279] bg-white cursor-pointer hover:bg-[#F7EFE5] text-xs">
                  <Upload className="w-4 h-4 text-[#6D1D26]" />
                  <span className="truncate">{file ? file.name : 'Pilih foto produk...'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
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
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#6D1D26] text-white text-sm font-semibold disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Buku Menu Asli Modal */}
      {refModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl max-w-4xl w-full p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E2CCB5] pb-3 mb-4">
              <h4 className="font-extrabold text-lg">Referensi Foto Buku Menu Asli BIANCONERO</h4>
              <button onClick={() => setRefModalOpen(false)} className="p-1 rounded-lg hover:bg-[#EFE1D1]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <img
                src="/assets/menu-asli-2.webp"
                alt="Menu Asli Halaman Coffee"
                className="w-full rounded-xl border border-[#E2CCB5]"
              />
              <img
                src="/assets/menu-asli-1.webp"
                alt="Menu Asli Halaman Non Coffee & Snack"
                className="w-full rounded-xl border border-[#E2CCB5]"
              />
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
