import React, { useState } from 'react';
import { MasterPelanggaran, UserRole } from '../types';
import { Plus, Edit, Trash2, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

interface MasterViolationsViewProps {
  masterViolations: MasterPelanggaran[];
  userRole: UserRole;
  onAddMasterViolation: (data: Partial<MasterPelanggaran>) => Promise<boolean>;
  onUpdateMasterViolation: (id: string, data: Partial<MasterPelanggaran>) => Promise<boolean>;
  onDeleteMasterViolation: (id: string) => Promise<boolean>;
}

export const MasterViolationsView: React.FC<MasterViolationsViewProps> = ({
  masterViolations,
  userRole,
  onAddMasterViolation,
  onUpdateMasterViolation,
  onDeleteMasterViolation
}) => {
  const [filterKategori, setFilterKategori] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMaster, setEditingMaster] = useState<MasterPelanggaran | null>(null);
  const [formData, setFormData] = useState({
    kode: '',
    namaPelanggaran: '',
    kategori: 'Ringan' as 'Ringan' | 'Sedang' | 'Berat',
    poin: 5,
    status: 'AKTIF' as 'AKTIF' | 'NON_AKTIF',
    keterangan: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const filteredList = masterViolations.filter(m => {
    if (filterKategori && m.kategori !== filterKategori) return false;
    return true;
  });

  const handleOpenAdd = () => {
    setEditingMaster(null);
    setFormData({
      kode: `PLG-${Date.now().toString().slice(-3)}`,
      namaPelanggaran: '',
      kategori: 'Ringan',
      poin: 5,
      status: 'AKTIF',
      keterangan: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (m: MasterPelanggaran) => {
    setEditingMaster(m);
    setFormData({
      kode: m.kode,
      namaPelanggaran: m.namaPelanggaran,
      kategori: m.kategori,
      poin: m.poin,
      status: m.status,
      keterangan: m.keterangan || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.namaPelanggaran || formData.poin <= 0) return;

    setSubmitting(true);
    let success = false;
    if (editingMaster) {
      success = await onUpdateMasterViolation(editingMaster.id, formData);
    } else {
      success = await onAddMasterViolation(formData);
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
            Master Jenis Pelanggaran & Bobot Poin
          </h2>
          <p className="text-xs text-slate-500">
            Sumber acuan resmi bobot poin pelanggaran kedisiplinan sekolah
          </p>
        </div>

        {userRole === 'ADMIN' && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Jenis Pelanggaran</span>
          </button>
        )}
      </div>

      {/* Filter Kategori */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600">Filter Kategori:</span>
          <button
            onClick={() => setFilterKategori('')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              filterKategori === '' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Semua
          </button>
          <button
            onClick={() => setFilterKategori('Ringan')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              filterKategori === 'Ringan' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Ringan
          </button>
          <button
            onClick={() => setFilterKategori('Sedang')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              filterKategori === 'Sedang' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Sedang
          </button>
          <button
            onClick={() => setFilterKategori('Berat')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              filterKategori === 'Berat' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Berat
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
            <tr>
              <th className="py-3 px-4">Kode</th>
              <th className="py-3 px-4">Nama Jenis Pelanggaran</th>
              <th className="py-3 px-4">Kategori</th>
              <th className="py-3 px-4 text-center">Bobot Poin</th>
              <th className="py-3 px-4">Keterangan Aturan</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {filteredList.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  Tidak ada data jenis pelanggaran.
                </td>
              </tr>
            ) : (
              filteredList.map(m => (
                <tr key={m.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-extrabold text-slate-600">{m.kode}</td>
                  <td className="py-3 px-4 font-bold text-slate-800">{m.namaPelanggaran}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                        m.kategori === 'Berat'
                          ? 'bg-rose-100 text-rose-800'
                          : m.kategori === 'Sedang'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {m.kategori}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="inline-block rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-extrabold text-white">
                      +{m.poin} Pts
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{m.keterangan || '-'}</td>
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
                            if (confirm(`Hapus Jenis Pelanggaran ${m.namaPelanggaran}?`)) {
                              onDeleteMasterViolation(m.id);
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
              {editingMaster ? 'Edit Master Pelanggaran' : 'Tambah Jenis Pelanggaran Baru'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Kode *</label>
                  <input
                    type="text"
                    required
                    value={formData.kode}
                    onChange={e => setFormData({ ...formData, kode: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Kategori *</label>
                  <select
                    value={formData.kategori}
                    onChange={e => setFormData({ ...formData, kategori: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Ringan">Ringan</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Berat">Berat</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Pelanggaran *</label>
                <input
                  type="text"
                  required
                  value={formData.namaPelanggaran}
                  onChange={e => setFormData({ ...formData, namaPelanggaran: e.target.value })}
                  placeholder="Contoh: Terlambat Masuk Sekolah"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Bobot Poin *</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={formData.poin}
                    onChange={e => setFormData({ ...formData, poin: Number(e.target.value) })}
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
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Keterangan Aturan</label>
                <textarea
                  rows={2}
                  value={formData.keterangan}
                  onChange={e => setFormData({ ...formData, keterangan: e.target.value })}
                  placeholder="Catatan aturan atau penanganan awal..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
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
