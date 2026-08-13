import React, { useState } from 'react';
import { Jurusan, UserRole } from '../types';
import { Plus, Edit, Trash2, GraduationCap, CheckCircle, XCircle } from 'lucide-react';

interface MajorsViewProps {
  majors: Jurusan[];
  userRole: UserRole;
  onAddMajor: (data: Partial<Jurusan>) => Promise<boolean>;
  onUpdateMajor: (id: string, data: Partial<Jurusan>) => Promise<boolean>;
  onDeleteMajor: (id: string) => Promise<boolean>;
}

export const MajorsView: React.FC<MajorsViewProps> = ({
  majors,
  userRole,
  onAddMajor,
  onUpdateMajor,
  onDeleteMajor
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMajor, setEditingMajor] = useState<Jurusan | null>(null);
  const [formData, setFormData] = useState({
    kode: '',
    namaJurusan: '',
    status: 'AKTIF' as 'AKTIF' | 'NON_AKTIF'
  });
  const [submitting, setSubmitting] = useState(false);

  const handleOpenAdd = () => {
    setEditingMajor(null);
    setFormData({ kode: '', namaJurusan: '', status: 'AKTIF' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (m: Jurusan) => {
    setEditingMajor(m);
    setFormData({
      kode: m.kode,
      namaJurusan: m.namaJurusan,
      status: m.status
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.kode || !formData.namaJurusan) return;

    setSubmitting(true);
    let success = false;
    if (editingMajor) {
      success = await onUpdateMajor(editingMajor.id, formData);
    } else {
      success = await onAddMajor(formData);
    }
    setSubmitting(false);

    if (success) {
      setIsModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
            Master Jurusan
          </h2>
          <p className="text-xs text-slate-500">
            Kelola daftar program keahlian / jurusan sekolah
          </p>
        </div>

        {userRole === 'ADMIN' && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Jurusan</span>
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
            <tr>
              <th className="py-3 px-4">Kode</th>
              <th className="py-3 px-4">Nama Jurusan</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {majors.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-slate-400">
                  Belum ada data jurusan.
                </td>
              </tr>
            ) : (
              majors.map(m => (
                <tr key={m.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-extrabold text-indigo-700">{m.kode}</td>
                  <td className="py-3 px-4 font-bold text-slate-800">{m.namaJurusan}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                        m.status === 'AKTIF' ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      {m.status === 'AKTIF' ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      {m.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {userRole === 'ADMIN' && (
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(m)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Hapus Jurusan ${m.namaJurusan}?`)) {
                              onDeleteMajor(m.id);
                            }
                          }}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-800 mb-4">
              {editingMajor ? 'Edit Jurusan' : 'Tambah Jurusan Baru'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Kode Jurusan *</label>
                <input
                  type="text"
                  required
                  value={formData.kode}
                  onChange={e => setFormData({ ...formData, kode: e.target.value })}
                  placeholder="Contoh: RPL, TKJ, AKL"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Jurusan *</label>
                <input
                  type="text"
                  required
                  value={formData.namaJurusan}
                  onChange={e => setFormData({ ...formData, namaJurusan: e.target.value })}
                  placeholder="Contoh: Rekayasa Perangkat Lunak"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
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
                  {submitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
