import React, { useState } from 'react';
import { Kelas, Jurusan, UserRole } from '../types';
import { Plus, Edit, Trash2, Building2, CheckCircle, XCircle } from 'lucide-react';

interface ClassesViewProps {
  classes: Kelas[];
  majors: Jurusan[];
  userRole: UserRole;
  onAddClass: (data: Partial<Kelas>) => Promise<boolean>;
  onUpdateClass: (id: string, data: Partial<Kelas>) => Promise<boolean>;
  onDeleteClass: (id: string) => Promise<boolean>;
}

export const ClassesView: React.FC<ClassesViewProps> = ({
  classes,
  majors,
  userRole,
  onAddClass,
  onUpdateClass,
  onDeleteClass
}) => {
  const [filterMajor, setFilterMajor] = useState('');
  const [filterTingkat, setFilterTingkat] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Kelas | null>(null);
  const [formData, setFormData] = useState({
    namaKelas: '',
    jurusanId: majors.length > 0 ? majors[0].id : '',
    tingkat: 'X' as 'X' | 'XI' | 'XII',
    status: 'AKTIF' as 'AKTIF' | 'NON_AKTIF'
  });
  const [submitting, setSubmitting] = useState(false);

  const filteredClasses = classes.filter(k => {
    if (filterMajor && k.jurusanId !== filterMajor) return false;
    if (filterTingkat && k.tingkat !== filterTingkat) return false;
    return true;
  });

  const handleOpenAdd = () => {
    setEditingClass(null);
    setFormData({
      namaKelas: '',
      jurusanId: majors.length > 0 ? majors[0].id : '',
      tingkat: 'X',
      status: 'AKTIF'
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (k: Kelas) => {
    setEditingClass(k);
    setFormData({
      namaKelas: k.namaKelas,
      jurusanId: k.jurusanId,
      tingkat: k.tingkat,
      status: k.status
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.namaKelas || !formData.jurusanId) return;

    setSubmitting(true);
    let success = false;
    if (editingClass) {
      success = await onUpdateClass(editingClass.id, formData);
    } else {
      success = await onAddClass(formData);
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
            Master Kelas
          </h2>
          <p className="text-xs text-slate-500">
            Kelola data rombel / kelas berelasi dengan Jurusan & Tingkat
          </p>
        </div>

        {userRole === 'ADMIN' && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Kelas</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Filter Jurusan</label>
          <select
            value={filterMajor}
            onChange={e => setFilterMajor(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Semua Jurusan</option>
            {majors.map(m => (
              <option key={m.id} value={m.id}>
                {m.namaJurusan} ({m.kode})
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1">
          <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Filter Tingkat</label>
          <select
            value={filterTingkat}
            onChange={e => setFilterTingkat(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Semua Tingkat</option>
            <option value="X">Tingkat X</option>
            <option value="XI">Tingkat XI</option>
            <option value="XII">Tingkat XII</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
            <tr>
              <th className="py-3 px-4">Nama Kelas</th>
              <th className="py-3 px-4">Jurusan</th>
              <th className="py-3 px-4">Tingkat</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {filteredClasses.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400">
                  Tidak ada kelas sesuai filter.
                </td>
              </tr>
            ) : (
              filteredClasses.map(k => (
                <tr key={k.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-bold text-slate-800">{k.namaKelas}</td>
                  <td className="py-3 px-4">{k.namaJurusan}</td>
                  <td className="py-3 px-4">
                    <span className="inline-block rounded px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-700">
                      Tingkat {k.tingkat}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                        k.status === 'AKTIF' ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      {k.status === 'AKTIF' ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      {k.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {userRole === 'ADMIN' && (
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(k)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Hapus Kelas ${k.namaKelas}?`)) {
                              onDeleteClass(k.id);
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
              {editingClass ? 'Edit Kelas' : 'Tambah Kelas Baru'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Kelas *</label>
                <input
                  type="text"
                  required
                  value={formData.namaKelas}
                  onChange={e => setFormData({ ...formData, namaKelas: e.target.value })}
                  placeholder="Contoh: X RPL 1, XI TKJ 2"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Jurusan *</label>
                <select
                  required
                  value={formData.jurusanId}
                  onChange={e => setFormData({ ...formData, jurusanId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Pilih Jurusan</option>
                  {majors.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.namaJurusan} ({m.kode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tingkat *</label>
                  <select
                    value={formData.tingkat}
                    onChange={e => setFormData({ ...formData, tingkat: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="X">X</option>
                    <option value="XI">XI</option>
                    <option value="XII">XII</option>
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
