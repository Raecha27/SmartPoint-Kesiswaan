import React, { useState } from 'react';
import { Siswa, Jurusan, Kelas, UserRole } from '../types';
import {
  Search,
  Filter,
  Plus,
  Edit,
  Trash2,
  Eye,
  RefreshCw,
  Users,
  CheckCircle,
  XCircle
} from 'lucide-react';

interface StudentsViewProps {
  students: Siswa[];
  majors: Jurusan[];
  classes: Kelas[];
  currentUserRole?: UserRole;
  userRole?: UserRole;
  onRefresh?: () => void;
  onAddStudent: (data: Partial<Siswa>) => Promise<boolean>;
  onUpdateStudent: (id: string, data: Partial<Siswa>) => Promise<boolean>;
  onDeleteStudent: (id: string) => Promise<boolean>;
  onSelectDetail?: (id: string) => void;
  onOpenDetail?: (siswa: Siswa) => void;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  students,
  majors,
  classes,
  currentUserRole,
  userRole,
  onRefresh,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onSelectDetail,
  onOpenDetail
}) => {
  const role = currentUserRole || userRole || 'KESISWAAN';
  const [search, setSearch] = useState('');
  const [filterMajor, setFilterMajor] = useState('');
  const [filterTingkat, setFilterTingkat] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Siswa | null>(null);
  const [formData, setFormData] = useState({
    nis: '',
    nisn: '',
    nama: '',
    jenisKelamin: 'L' as 'L' | 'P',
    jurusanId: '',
    tingkat: 'X' as 'X' | 'XI' | 'XII',
    kelasId: '',
    status: 'AKTIF' as 'AKTIF' | 'NON_AKTIF'
  });
  const [submitting, setSubmitting] = useState(false);

  // Filtered Students
  const filteredStudents = students.filter(s => {
    if (search) {
      const matchSearch =
        s.nama.toLowerCase().includes(search.toLowerCase()) ||
        s.nis.toLowerCase().includes(search.toLowerCase()) ||
        (s.nisn && s.nisn.toLowerCase().includes(search.toLowerCase()));
      if (!matchSearch) return false;
    }
    if (filterMajor && s.jurusanId !== filterMajor) return false;
    if (filterTingkat && s.tingkat !== filterTingkat) return false;
    if (filterClass && s.kelasId !== filterClass) return false;
    if (filterStatus && s.status !== filterStatus) return false;
    return true;
  });

  const availableClassesModal = classes.filter(k => {
    if (formData.jurusanId && k.jurusanId !== formData.jurusanId) return false;
    if (formData.tingkat && k.tingkat !== formData.tingkat) return false;
    return true;
  });

  const availableClassesFilter = classes.filter(k => {
    if (filterMajor && k.jurusanId !== filterMajor) return false;
    if (filterTingkat && k.tingkat !== filterTingkat) return false;
    return true;
  });

  const handleOpenAddModal = () => {
    setEditingStudent(null);
    setFormData({
      nis: '',
      nisn: '',
      nama: '',
      jenisKelamin: 'L',
      jurusanId: majors.length > 0 ? majors[0].id : '',
      tingkat: 'X',
      kelasId: classes.length > 0 ? classes[0].id : '',
      status: 'AKTIF'
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (student: Siswa) => {
    setEditingStudent(student);
    setFormData({
      nis: student.nis,
      nisn: student.nisn || '',
      nama: student.nama,
      jenisKelamin: student.jenisKelamin,
      jurusanId: student.jurusanId,
      tingkat: student.tingkat,
      kelasId: student.kelasId,
      status: student.status
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nis || !formData.nama || !formData.jurusanId || !formData.kelasId) {
      alert('Mohon lengkapi seluruh field wajib (NIS, Nama, Jurusan, Kelas)!');
      return;
    }

    setSubmitting(true);
    let success = false;
    if (editingStudent) {
      success = await onUpdateStudent(editingStudent.id, formData);
    } else {
      success = await onAddStudent(formData);
    }
    setSubmitting(false);

    if (success) {
      setIsModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
            Data Siswa
          </h2>
          <p className="text-xs text-slate-500">
            Kelola master data siswa terhubung langsung ke database Supabase
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
              title="Ambil data terbaru dari Supabase"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh Data</span>
            </button>
          )}

          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Siswa</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari Nama / NIS / NISN..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Filter Jurusan */}
          <div>
            <select
              value={filterMajor}
              onChange={e => {
                setFilterMajor(e.target.value);
                setFilterClass('');
              }}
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

          {/* Filter Tingkat */}
          <div>
            <select
              value={filterTingkat}
              onChange={e => {
                setFilterTingkat(e.target.value);
                setFilterClass('');
              }}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Semua Tingkat</option>
              <option value="X">Tingkat X</option>
              <option value="XI">Tingkat XI</option>
              <option value="XII">Tingkat XII</option>
            </select>
          </div>

          {/* Filter Kelas */}
          <div>
            <select
              value={filterClass}
              onChange={e => setFilterClass(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Semua Kelas</option>
              {availableClassesFilter.map(k => (
                <option key={k.id} value={k.id}>
                  {k.namaKelas}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Status */}
          <div>
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Semua Status</option>
              <option value="AKTIF">Aktif</option>
              <option value="NON_AKTIF">Non-Aktif</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">NIS / NISN</th>
                <th className="py-3 px-4">Nama Siswa</th>
                <th className="py-3 px-4">L/P</th>
                <th className="py-3 px-4">Jurusan</th>
                <th className="py-3 px-4">Tingkat / Kelas</th>
                <th className="py-3 px-4 text-center">Total Poin</th>
                <th className="py-3 px-4">Status Kedisiplinan</th>
                <th className="py-3 px-4">Status Siswa</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    Tidak ada data siswa ditemukan.
                  </td>
                </tr>
              ) : (
                filteredStudents.map(s => {
                  const points = s.totalPoin || 0;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-800">{s.nis}</p>
                        <p className="text-[10px] text-slate-400">NISN: {s.nisn || '-'}</p>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-800">{s.nama}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            s.jenisKelamin === 'L'
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-pink-50 text-pink-700'
                          }`}
                        >
                          {s.jenisKelamin}
                        </span>
                      </td>
                      <td className="py-3 px-4">{s.namaJurusan}</td>
                      <td className="py-3 px-4">
                        {s.tingkat} - {s.namaKelas}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                            points >= 60
                              ? 'bg-rose-100 text-rose-700'
                              : points >= 20
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {points} Pts
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 border border-slate-200">
                          {s.statusKedisiplinan || 'Peringatan Lisan Pertama'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                            s.status === 'AKTIF' ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        >
                          {s.status === 'AKTIF' ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              if (onOpenDetail) onOpenDetail(s);
                              if (onSelectDetail) onSelectDetail(s.id);
                            }}
                            title="Detail Poin & Riwayat"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          <button
                            onClick={() => handleOpenEditModal(s)}
                            title="Edit Data Siswa"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>

                          {role === 'ADMIN' && (
                            <button
                              onClick={() => {
                                if (
                                  confirm(
                                    `Apakah Anda yakin ingin menghapus data siswa ${s.nama} dari database?`
                                  )
                                ) {
                                  onDeleteStudent(s.id);
                                }
                              }}
                              title="Hapus Siswa"
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add / Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-800 mb-4">
              {editingStudent ? 'Edit Master Siswa' : 'Tambah Siswa Baru'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">NIS *</label>
                  <input
                    type="text"
                    required
                    value={formData.nis}
                    onChange={e => setFormData({ ...formData, nis: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                    placeholder="Contoh: 20261001"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">NISN</label>
                  <input
                    type="text"
                    value={formData.nisn}
                    onChange={e => setFormData({ ...formData, nisn: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                    placeholder="Contoh: 0081234567"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={formData.nama}
                  onChange={e => setFormData({ ...formData, nama: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  placeholder="Nama Lengkap Siswa"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Jenis Kelamin *</label>
                  <select
                    value={formData.jenisKelamin}
                    onChange={e => setFormData({ ...formData, jenisKelamin: e.target.value as 'L' | 'P' })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Status Siswa *</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as 'AKTIF' | 'NON_AKTIF' })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="AKTIF">Aktif</option>
                    <option value="NON_AKTIF">Non-Aktif</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Jurusan *</label>
                  <select
                    required
                    value={formData.jurusanId}
                    onChange={e => setFormData({ ...formData, jurusanId: e.target.value, kelasId: '' })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Pilih</option>
                    {majors.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.kode}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tingkat *</label>
                  <select
                    value={formData.tingkat}
                    onChange={e => setFormData({ ...formData, tingkat: e.target.value as any, kelasId: '' })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="X">X</option>
                    <option value="XI">XI</option>
                    <option value="XII">XII</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Kelas *</label>
                  <select
                    required
                    value={formData.kelasId}
                    onChange={e => setFormData({ ...formData, kelasId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Pilih Kelas</option>
                    {availableClassesModal.map(k => (
                      <option key={k.id} value={k.id}>
                        {k.namaKelas}
                      </option>
                    ))}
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
                  {submitting ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
