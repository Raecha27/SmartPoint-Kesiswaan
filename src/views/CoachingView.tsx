import React, { useState } from 'react';
import { Pembinaan, Siswa, UserRole } from '../types';
import { BookOpen, Plus, Search, Calendar, CheckCircle, UserCheck } from 'lucide-react';

interface CoachingViewProps {
  coachingList: Pembinaan[];
  students: Siswa[];
  userRole: UserRole;
  onAddCoaching: (data: Partial<Pembinaan>) => Promise<boolean>;
}

export const CoachingView: React.FC<CoachingViewProps> = ({
  coachingList,
  students,
  userRole,
  onAddCoaching
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSiswaId, setSelectedSiswaId] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [jenisPembinaan, setJenisPembinaan] = useState('Pembinaan Wali Kelas & BK');
  const [catatan, setCatatan] = useState('');
  const [tindakLanjut, setTindakLanjut] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const searchedStudents = students.filter(s => {
    if (!studentSearch) return true;
    const q = studentSearch.toLowerCase();
    return (
      s.nama.toLowerCase().includes(q) ||
      s.nis.toLowerCase().includes(q) ||
      (s.namaKelas && s.namaKelas.toLowerCase().includes(q))
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSiswaId || !catatan || !tindakLanjut) {
      alert('Mohon lengkapi data pembinaan!');
      return;
    }

    setSubmitting(true);
    const success = await onAddCoaching({
      siswaId: selectedSiswaId,
      tanggal,
      jenisPembinaan,
      catatan,
      tindakLanjut
    });
    setSubmitting(false);

    if (success) {
      setIsModalOpen(false);
      setCatatan('');
      setTindakLanjut('');
      setSelectedSiswaId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
            Modul Pembinaan & Bimbingan Konseling Siswa
          </h2>
          <p className="text-xs text-slate-500">
            Catat hasil bimbingan, konseling, dan pemanggilan orang tua siswa terintegrasi di Supabase
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Sesi Pembinaan</span>
        </button>
      </div>

      {/* Table Coaching List */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
            <tr>
              <th className="py-3 px-4">Tanggal</th>
              <th className="py-3 px-4">Siswa</th>
              <th className="py-3 px-4">Kelas / Jurusan</th>
              <th className="py-3 px-4">Jenis Pembinaan</th>
              <th className="py-3 px-4">Catatan Sesi</th>
              <th className="py-3 px-4">Tindak Lanjut / Rekomendasi</th>
              <th className="py-3 px-4">Petugas BK / Kesiswaan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {coachingList.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  Belum ada catatan pembinaan tersimpan.
                </td>
              </tr>
            ) : (
              coachingList.map(c => (
                <tr key={c.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-semibold text-slate-600 whitespace-nowrap">{c.tanggal}</td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-800">{c.namaSiswa}</p>
                    <p className="text-[10px] text-slate-400">NIS: {c.nis}</p>
                  </td>
                  <td className="py-3 px-4">{c.namaKelas} ({c.namaJurusan})</td>
                  <td className="py-3 px-4">
                    <span className="inline-block rounded px-2 py-0.5 text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {c.jenisPembinaan}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600 max-w-xs">{c.catatan}</td>
                  <td className="py-3 px-4 text-emerald-700 font-semibold max-w-xs">{c.tindakLanjut}</td>
                  <td className="py-3 px-4 text-slate-600">{c.namaPetugas}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Add Coaching */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-800 mb-4">
              Pencatatan Sesi Pembinaan Siswa
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Cari Siswa *</label>
                <input
                  type="text"
                  placeholder="Ketik Nama, NIS, atau Kelas..."
                  value={studentSearch}
                  onChange={e => setStudentSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-800 mb-1.5 focus:border-indigo-500 focus:outline-none"
                />
                <select
                  required
                  value={selectedSiswaId}
                  onChange={e => setSelectedSiswaId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">-- Pilih Siswa --</option>
                  {searchedStudents.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.nama} | NIS: {s.nis} | Kelas: {s.namaKelas} (Poin: {s.totalPoin || 0} Pts)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tanggal *</label>
                  <input
                    type="date"
                    required
                    value={tanggal}
                    onChange={e => setTanggal(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Jenis Pembinaan *</label>
                  <select
                    value={jenisPembinaan}
                    onChange={e => setJenisPembinaan(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Pembinaan Pertama (Teguran Lisan)">Pembinaan Pertama (Teguran Lisan)</option>
                    <option value="Pembinaan Wali Kelas & BK">Pembinaan Wali Kelas & BK</option>
                    <option value="Pemanggilan Orang Tua 1">Pemanggilan Orang Tua 1</option>
                    <option value="Pemanggilan Orang Tua 2 (SP2)">Pemanggilan Orang Tua 2 (SP2)</option>
                    <option value="Pembinaan Khusus & Skorsing">Pembinaan Khusus & Skorsing</option>
                    <option value="Tindakan Lanjutan Sidang Pleno">Tindakan Lanjutan Sidang Pleno</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Catatan Hasil Sesi *</label>
                <textarea
                  rows={3}
                  required
                  value={catatan}
                  onChange={e => setCatatan(e.target.value)}
                  placeholder="Penjelasan respon siswa, komitmen lisan, atau pengakuan kesalahan..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Tindak Lanjut & Rekomendasi *</label>
                <input
                  type="text"
                  required
                  value={tindakLanjut}
                  onChange={e => setTindakLanjut(e.target.value)}
                  placeholder="Contoh: Penandatanganan Surat Perjanjian SP1 / Jadwal kunjungan rumah"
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
                  {submitting ? 'Menyimpan...' : 'Simpan Pembinaan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
