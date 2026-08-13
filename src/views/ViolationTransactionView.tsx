import React, { useState } from 'react';
import { Siswa, MasterPelanggaran, Pelanggaran, UserRole } from '../types';
import {
  FileSpreadsheet,
  Search,
  Plus,
  Trash2,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Award
} from 'lucide-react';

interface ViolationTransactionViewProps {
  students: Siswa[];
  masterViolations: MasterPelanggaran[];
  violations: Pelanggaran[];
  userRole: UserRole;
  onSaveViolation: (data: {
    siswaId: string;
    pelanggaranId: string;
    tanggal: string;
    keterangan: string;
  }) => Promise<boolean>;
  onDeleteViolation: (id: string) => Promise<boolean>;
}

export const ViolationTransactionView: React.FC<ViolationTransactionViewProps> = ({
  students,
  masterViolations,
  violations,
  userRole,
  onSaveViolation,
  onDeleteViolation
}) => {
  const [selectedSiswaId, setSelectedSiswaId] = useState('');
  const [selectedPelanggaranId, setSelectedPelanggaranId] = useState('');
  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [keterangan, setKeterangan] = useState('');

  const [studentSearch, setStudentSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Selected Student Preview
  const selectedStudent = students.find(s => s.id === selectedSiswaId);
  // Selected Violation Preview
  const selectedMaster = masterViolations.find(m => m.id === selectedPelanggaranId);

  // Filter students for autocomplete select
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
    if (!selectedSiswaId || !selectedPelanggaranId) {
      alert('Pilih Siswa dan Jenis Pelanggaran terlebih dahulu!');
      return;
    }

    setSubmitting(true);
    const success = await onSaveViolation({
      siswaId: selectedSiswaId,
      pelanggaranId: selectedPelanggaranId,
      tanggal,
      keterangan
    });
    setSubmitting(false);

    if (success) {
      // Reset form
      setKeterangan('');
      setSelectedPelanggaranId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
          Pencatatan Transaksi Pelanggaran Siswa
        </h2>
        <p className="text-xs text-slate-500">
          Setiap pelanggaran otomatis menambah poin di database Supabase dan meng-update status kedisiplinan
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Input Form */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
            <span>Form Input Pelanggaran</span>
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Step 1: Pilih Siswa */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                1. Cari & Pilih Siswa *
              </label>

              <div className="relative mb-2">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Ketik Nama, NIS, atau Kelas siswa..."
                  value={studentSearch}
                  onChange={e => setStudentSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <select
                required
                value={selectedSiswaId}
                onChange={e => setSelectedSiswaId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">-- Pilih Siswa ({searchedStudents.length} siswa) --</option>
                {searchedStudents.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.nama} | NIS: {s.nis} | Kelas: {s.namaKelas} ({s.namaJurusan}) — Poin Saat Ini: {s.totalPoin || 0} Pts
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Student Card Info */}
            {selectedStudent && (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-indigo-950">{selectedStudent.nama}</p>
                  <p className="text-[11px] text-indigo-700">
                    NIS: {selectedStudent.nis} • Kelas: {selectedStudent.namaKelas} ({selectedStudent.namaJurusan})
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-extrabold text-white">
                    Poin: {selectedStudent.totalPoin || 0} Pts
                  </span>
                  <p className="text-[10px] font-semibold text-indigo-800 mt-0.5">
                    {selectedStudent.statusKedisiplinan}
                  </p>
                </div>
              </div>
            )}

            {/* Step 2: Pilih Pelanggaran */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                2. Pilih Jenis Pelanggaran *
              </label>
              <select
                required
                value={selectedPelanggaranId}
                onChange={e => setSelectedPelanggaranId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">-- Pilih Jenis Pelanggaran --</option>
                {masterViolations
                  .filter(m => m.status === 'AKTIF')
                  .map(m => (
                    <option key={m.id} value={m.id}>
                      [{m.kategori.toUpperCase()}] {m.namaPelanggaran} — (+{m.poin} Poin)
                    </option>
                  ))}
              </select>
            </div>

            {/* Selected Master Violation Info */}
            {selectedMaster && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="inline-block rounded px-2 py-0.5 text-[10px] font-bold bg-amber-200 text-amber-900 mb-1">
                    Kategori {selectedMaster.kategori}
                  </span>
                  <p className="font-bold text-amber-950">{selectedMaster.namaPelanggaran}</p>
                  {selectedMaster.keterangan && (
                    <p className="text-[11px] text-amber-800">{selectedMaster.keterangan}</p>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-lg font-extrabold text-rose-700">+{selectedMaster.poin} Poin</span>
                </div>
              </div>
            )}

            {/* Step 3: Tanggal & Keterangan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tanggal Kejadian *
                </label>
                <input
                  type="date"
                  required
                  value={tanggal}
                  onChange={e => setTanggal(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Keterangan / Kronologi Singkat
                </label>
                <input
                  type="text"
                  value={keterangan}
                  onChange={e => setKeterangan(e.target.value)}
                  placeholder="Contoh: Terlambat 15 menit karena kendaraan mogok"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting || !selectedSiswaId || !selectedPelanggaranId}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50 transition"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {submitting ? 'Menyimpan ke Supabase...' : 'Simpan Transaksi Pelanggaran'}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Calculation Preview Box */}
        <div className="rounded-2xl border border-slate-200 bg-slate-900 text-white p-5 shadow-md flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-indigo-300 flex items-center gap-1.5">
              <Award className="h-4 w-4" />
              <span>Simulasi & Akumulasi Poin</span>
            </h3>

            {selectedStudent && selectedMaster ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl bg-slate-800 p-3 space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Siswa Terpilih</p>
                  <p className="font-bold text-slate-200">{selectedStudent.nama}</p>
                  <p className="text-[11px] text-slate-400">Poin Awal: {selectedStudent.totalPoin || 0} Pts</p>
                </div>

                <div className="rounded-xl bg-slate-800 p-3 space-y-1">
                  <p className="text-[10px] font-bold text-amber-400 uppercase">Poin Tambahan</p>
                  <p className="font-bold text-amber-300">+{selectedMaster.poin} Pts</p>
                  <p className="text-[11px] text-slate-400">{selectedMaster.namaPelanggaran}</p>
                </div>

                <div className="rounded-xl bg-indigo-950 border border-indigo-800 p-3 space-y-1">
                  <p className="text-[10px] font-bold text-indigo-300 uppercase">Proyeksi Poin Baru</p>
                  <p className="text-2xl font-extrabold text-emerald-400">
                    {(selectedStudent.totalPoin || 0) + selectedMaster.poin} Pts
                  </p>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                <AlertTriangle className="h-8 w-8 mx-auto text-slate-600" />
                <p>Pilih siswa dan jenis pelanggaran di form kiri untuk melihat kalkulasi otomatis.</p>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-slate-800/80 p-3 text-[11px] text-slate-400">
            <p className="font-bold text-slate-300">Supabase Auto-Recalculate</p>
            <p>Sistem database Supabase akan secara otomatis me-rekap poin dan me-refresh status kedisiplinan siswa.</p>
          </div>
        </div>
      </div>

      {/* Table Transaksi Terkini */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden space-y-2">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">
            Daftar Transaksi Pelanggaran Terdaftar di Supabase
          </h3>
          <span className="text-xs text-slate-500 font-semibold">Total: {violations.length} Transaksi</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Siswa</th>
                <th className="py-3 px-4">Kelas / Jurusan</th>
                <th className="py-3 px-4">Jenis Pelanggaran</th>
                <th className="py-3 px-4 text-center">Poin</th>
                <th className="py-3 px-4">Keterangan</th>
                <th className="py-3 px-4">Petugas</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {violations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Belum ada riwayat transaksi pelanggaran.
                  </td>
                </tr>
              ) : (
                violations.map(v => (
                  <tr key={v.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-semibold text-slate-600 whitespace-nowrap">{v.tanggal}</td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-800">{v.namaSiswa}</p>
                      <p className="text-[10px] text-slate-400">NIS: {v.nis}</p>
                    </td>
                    <td className="py-3 px-4">{v.namaKelas} ({v.namaJurusan})</td>
                    <td className="py-3 px-4 font-bold text-slate-800">{v.namaPelanggaran}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-block rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-extrabold text-rose-800">
                        +{v.poin}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{v.keterangan || '-'}</td>
                    <td className="py-3 px-4 text-slate-600">{v.namaPetugas}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          if (confirm(`Hapus transaksi pelanggaran ${v.namaSiswa}? Total poin siswa akan berkurang ${v.poin} pts.`)) {
                            onDeleteViolation(v.id);
                          }
                        }}
                        title="Hapus / Batalkan Transaksi"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
