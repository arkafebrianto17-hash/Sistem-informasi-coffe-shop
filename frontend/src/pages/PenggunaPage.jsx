import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { apiRequest } from '../lib/api';
import { getStatusBadgeClass } from '../utils/format';

const EMPTY_FORM = {
  nama: '',
  username: '',
  password: '',
  role: 'KASIR',
  status: 'Aktif',
};

export default function PenggunaPage() {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadUsers() {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (roleFilter) params.set('role', roleFilter);
      const res = await apiRequest(`/api/users?${params.toString()}`);
      setUsers(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, [q, roleFilter]);

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(u) {
    setEditing(u);
    setForm({
      nama: u.nama,
      username: u.username,
      password: '',
      role: u.role,
      status: u.status,
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError('');
    if (!form.nama.trim() || !form.username.trim()) {
      setFormError('Nama dan username wajib diisi.');
      return;
    }
    if (!editing && form.password.length < 6) {
      setFormError('Password minimal 6 karakter.');
      return;
    }
    if (editing && form.password && form.password.length < 6) {
      setFormError('Password baru minimal 6 karakter.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await apiRequest(`/api/users/${editing.id_pengguna}`, {
          method: 'PUT',
          body: form,
        });
      } else {
        await apiRequest('/api/users', {
          method: 'POST',
          body: form,
        });
      }
      setModalOpen(false);
      loadUsers();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(u) {
    if (!window.confirm(`Hapus pengguna "${u.nama}" (${u.username})?`)) return;
    try {
      setError('');
      await apiRequest(`/api/users/${u.id_pengguna}`, { method: 'DELETE' });
      loadUsers();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AppLayout
      title="Kelola Pengguna"
      subtitle="Manajemen akun Admin, Kasir, Barista, dan Pelanggan"
      headerActions={
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6D1D26] hover:bg-[#58151D] text-white text-xs sm:text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Pengguna</span>
        </button>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8B6A55] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama atau username..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
          >
            <option value="">Semua Role</option>
            <option value="ADMIN">ADMIN</option>
            <option value="KASIR">KASIR</option>
            <option value="BARISTA">BARISTA</option>
            <option value="PELANGGAN">PELANGGAN</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F7EFE5] text-[#543324] text-xs uppercase">
                <th className="py-3 px-3 text-left rounded-l-lg">ID</th>
                <th className="py-3 px-3 text-left">Nama</th>
                <th className="py-3 px-3 text-left">Username</th>
                <th className="py-3 px-3 text-center">Role</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-center rounded-r-lg">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE1D1]">
              {users.map((u) => (
                <tr key={u.id_pengguna} className="hover:bg-[#F7EFE5]/60">
                  <td className="py-3 px-3 font-semibold text-[#7A5B47]">#{u.id_pengguna}</td>
                  <td className="py-3 px-3 font-bold text-[#2B1810]">{u.nama}</td>
                  <td className="py-3 px-3 text-[#543324]">{u.username}</td>
                  <td className="py-3 px-3 text-center">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#2B1810] text-white">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadgeClass(
                        u.status
                      )}`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <div className="inline-flex gap-2">
                      <button
                        onClick={() => openEdit(u)}
                        className="p-1.5 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200"
                        title="Edit Pengguna"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(u)}
                        className="p-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200"
                        title="Hapus Pengguna"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-[#7A5B47]">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    Tidak ada pengguna ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FCF9F5] border border-[#E2CCB5] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2CCB5] pb-3 mb-4">
              <h4 className="font-extrabold text-lg text-[#2B1810]">
                {editing ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
              </h4>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[#EFE1D1]"
              >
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
                <label className="block text-xs font-semibold mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Username</label>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {editing ? 'Password Baru (kosongkan jika tidak diubah)' : 'Password'}
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Role</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="KASIR">KASIR</option>
                    <option value="BARISTA">BARISTA</option>
                    <option value="PELANGGAN">PELANGGAN</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2CCB5] bg-white text-sm"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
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
                  className="px-4 py-2 rounded-xl bg-[#6D1D26] hover:bg-[#58151D] text-white text-sm font-semibold disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
