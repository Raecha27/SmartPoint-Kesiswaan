import React from 'react';
import { Siswa, Pelanggaran, Pembinaan } from '../types';
import {
  X,
  Printer,
  ShieldAlert,
  Award,
  History,
  BookOpen,
  Calendar,
  UserCheck
} from 'lucide-react';

interface StudentDetailModalProps {
  isOpen: boolean;
  siswa: Siswa | null;
  violations: Pelanggaran[];
  coachingList: Pembinaan[];
  onClose: () => void;
}

export const StudentDetailModal: React.FC<StudentDetailModalProps> = ({
  isOpen,
  siswa,
  violations,
  coachingList,
  onClose
}) => {
  if (!isOpen || !siswa) return null;

  const studentViolations = violations.filter(v => v.siswaId === siswa.id);
  const studentCoaching = coachingList.filter(c => c.siswaId === siswa.id);
  const points = siswa.totalPoin || 0;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in overflow-y-auto">
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl overflow-hidden my-8">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white print:hidden">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-indigo-400" />
            <h3 className="text-base font-bold">Kartu Rekam Kedisiplinan & Poin Siswa</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak Rekap</span>
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Body / Printable Content */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Header Info */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                Kartu Poin Siswa
              </span>
              <h2 className="text-xl font-extrabold text-slate-900">{siswa.nama}</h2>
              <div className="text-xs text-slate-600 space-y-0.5">
                <p>
                  <span className="font-semibold">NIS:</span> {siswa.nis} |{' '}
                  <span className="font-semibold">NISN:</span> {siswa.nisn || '-'}
                </p>
                <p>
                  <span className="font-semibold">Kelas:</span> {siswa.tingkat} - {siswa.namaKelas} |{' '}
                  <span className="font-semibold">Jurusan:</span> {siswa.namaJurusan}
                </p>
                <p>
                  <span className="font-semibold">Jenis Kelamin:</span> {siswa.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-1 min-w-[200px]">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Akumulasi Total Poin</span>
              <span className="text-3xl font-extrabold text-rose-600">{points} Pts</span>
              <span className="text-xs font-bold text-slate-700 rounded bg-amber-100 px-2 py-0.5">
                {siswa.statusKedisiplinan}
              </span>
            </div>
          </div>

          {/* Section: Riwayat Pelanggaran */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <History className="h-4 w-4 text-indigo-600" />
              <span>Riwayat Transaksi Pelanggaran ({studentViolations.length})</span>
            </h4>

            <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600 text-[10px] uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Tanggal</th>
                    <th className="py-2.5 px-3">Jenis Pelanggaran</th>
                    <th className="py-2.5 px-3">Kategori</th>
                    <th className="py-2.5 px-3 text-center">Poin</th>
                    <th className="py-2.5 px-3">Keterangan</th>
                    <th className="py-2.5 px-3">Petugas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {studentViolations.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        Tidak ada catatan pelanggaran untuk siswa ini.
                      </td>
                    </tr>
                  ) : (
                    studentViolations.map(v => (
                      <tr key={v.id}>
                        <td className="py-2.5 px-3 font-semibold text-slate-600">{v.tanggal}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-800">{v.namaPelanggaran}</td>
                        <td className="py-2.5 px-3">{v.kategoriPelanggaran}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-block rounded-full bg-rose-100 px-2 py-0.5 text-xs font-extrabold text-rose-800">
                            +{v.poin}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">{v.keterangan || '-'}</td>
                        <td className="py-2.5 px-3 text-slate-600">{v.namaPetugas}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section: Riwayat Pembinaan */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-emerald-600" />
              <span>Catatan Sesi Pembinaan & Tindak Lanjut ({studentCoaching.length})</span>
            </h4>

            <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600 text-[10px] uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Tanggal</th>
                    <th className="py-2.5 px-3">Jenis Pembinaan</th>
                    <th className="py-2.5 px-3">Catatan Pembinaan</th>
                    <th className="py-2.5 px-3">Tindak Lanjut</th>
                    <th className="py-2.5 px-3">Petugas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {studentCoaching.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        Belum ada catatan pembinaan.
                      </td>
                    </tr>
                  ) : (
                    studentCoaching.map(c => (
                      <tr key={c.id}>
                        <td className="py-2.5 px-3 font-semibold text-slate-600">{c.tanggal}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-800">{c.jenisPembinaan}</td>
                        <td className="py-2.5 px-3 text-slate-600">{c.catatan}</td>
                        <td className="py-2.5 px-3 text-emerald-700 font-semibold">{c.tindakLanjut}</td>
                        <td className="py-2.5 px-3 text-slate-600">{c.namaPetugas}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 flex justify-end print:hidden">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
