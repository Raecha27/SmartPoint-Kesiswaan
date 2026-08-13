import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { UserCheck, Plus, Edit, Trash2, CheckCircle, XCircle } from 'lucide-react';

interface UsersViewProps {
  users: User[];
  currentUserRole: UserRole;
  onAddUser: (data: Partial<User>) => Promise<boolean>;
  onUpdateUser: (id: string, data: Partial<User>) => Promise<boolean>;
  onDeleteUser: (id: string) => Promise<boolean>;
}

export const UsersView: React.FC<UsersViewProps> = ({
  users,
  currentUserRole,
  onAddUser,
  onUpdateUser,
  onDeleteUser
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    nama: '',
    role: 'KESISWAAN' as UserRole,
    status: 'AKTIF' as 'AKTIF' | 'NON_AKTIF'
  });
  const [submitting, setSubmitting] = useState(false);

  const handleOpenAdd = () => {
    setEditingUser(null);
    setFormData({ username: '', nama: '', role: 'KESISWAAN', status: 'AKTIF' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (u: User) => {
    setEditingUser(u);
    setFormData({
      username: u.username,
      nama: u.nama,
      role: u.role,
      status: u.status
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username || !formData.nama) return;

    setSubmitting(true);
    let success = false;
    if (editingUser) {
      success = await onUpdateUser(editingUser.id, formData);
    } else {
      success = await onAddUser(formData);
    }
    setSubmitting(false);

    if (success) {
      setIsModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
            Kelola User & Hak Akses Pengguna
          </h2>
          <p className="text-xs text-slate-500">
            Daftar petugas Kesiswaan & Admin terdaftar pada database Supabase
          </p>
        </div>

        {currentUserRole === 'ADMIN' && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah User Baru</span>
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
            <tr>
              <th className="py-3 px-4">Username</th>
              <th className="py-3 px-4">Nama Petugas</th>
              <th className="py-3 px-4">Role Hak Akses</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {users.map(u => (
              <tr key={u.id} className="hover:bg-slate-50/80 transition">
                <td className="py-3 px-4 font-bold text-slate-800">{u.username}</td>
                <td className="py-3 px-4 font-semibold text-slate-700">{u.nama}</td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                      u.role === 'ADMIN' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                      u.status === 'AKTIF' ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    {u.status === 'AKTIF' ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                    {u.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  {currentUserRole === 'ADMIN' && (
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(u)}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      {u.username !== 'admin' && (
                        <button
                          onClick={() => {
                            if (confirm(`Hapus User ${u.username}?`)) {
                              onDeleteUser(u.id);
                            }
                          }}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-800 mb-4">
              {editingUser ? 'Edit User' : 'Tambah User Baru'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Username *</label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={e => setFormData({ ...formData, username: e.target.value })}
                  placeholder="Contoh: guru_piket_01"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={formData.nama}
                  onChange={e => setFormData({ ...formData, nama: e.target.value })}
                  placeholder="Nama Lengkap Petugas"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Role Access *</label>
                  <select
                    value={formData.role}
                    onChange={e => setFormData({ ...formData, role: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="KESISWAAN">KESISWAAN</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Status *</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="AKTIF">Aktif</option>
                    <option value="NON_AKTIF">Non-Aktif</option>
                  </select>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
