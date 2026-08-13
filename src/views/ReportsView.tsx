import React, { useState } from 'react';
import { Siswa, Jurusan, Kelas, Pelanggaran, MasterPelanggaran } from '../types';
import {
  FileText,
  Filter,
  Download,
  Printer,
  FileSpreadsheet,
  BarChart3,
  Users,
  Award
} from 'lucide-react';

interface ReportsViewProps {
  students: Siswa[];
  majors: Jurusan[];
  classes: Kelas[];
  violations: Pelanggaran[];
  masterViolations: MasterPelanggaran[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  students,
  majors,
  classes,
  violations,
  masterViolations
}) => {
  const [filterMajor, setFilterMajor] = useState('');
  const [filterTingkat, setFilterTingkat] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterKategori, setFilterKategori] = useState('');

  // Filtered Students & Violations based on active controls
  const filteredStudents = students.filter(s => {
    if (filterMajor && s.jurusanId !== filterMajor) return false;
    if (filterTingkat && s.tingkat !== filterTingkat) return false;
    if (filterClass && s.kelasId !== filterClass) return false;
    return true;
  });

  const studentIdSet = new Set(filteredStudents.map(s => s.id));

  const filteredViolations = violations.filter(v => {
    if (!studentIdSet.has(v.siswaId)) return false;
    if (filterKategori && v.kategoriPelanggaran !== filterKategori) return false;
    return true;
  });

  const totalPoints = filteredViolations.reduce((acc, curr) => acc + (Number(curr.poin) || 0), 0);

  // Top Violator in active filter
  const topViolators = [...filteredStudents]
    .filter(s => (s.totalPoin || 0) > 0)
    .sort((a, b) => (b.totalPoin || 0) - (a.totalPoin || 0));

  // Helper function to export CSV
  const exportToCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map(e => e.map(x => `"${String(x).replace(/"/g, '""')}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportStudents = () => {
    const headers = ['ID', 'NIS', 'NISN', 'Nama Siswa', 'L/P', 'Jurusan', 'Tingkat', 'Kelas', 'Total Poin', 'Status Kedisiplinan', 'Status Siswa'];
    const rows = filteredStudents.map(s => [
      s.id,
      s.nis,
      s.nisn || '',
      s.nama,
      s.jenisKelamin,
      s.namaJurusan || '',
      s.tingkat,
      s.namaKelas || '',
      s.totalPoin || 0,
      s.statusKedisiplinan || 'Normal',
      s.status
    ]);
    exportToCSV(`EXPORT_DATA_SISWA_${new Date().toISOString().split('T')[0]}`, headers, rows);
  };

  const handleExportViolations = () => {
    const headers = ['ID Transaksi', 'Tanggal', 'NIS', 'Nama Siswa', 'Jurusan', 'Tingkat', 'Kelas', 'Jenis Pelanggaran', 'Kategori', 'Poin', 'Keterangan', 'Petugas'];
    const rows = filteredViolations.map(v => [
      v.id,
      v.tanggal,
      v.nis,
      v.namaSiswa || '',
      v.namaJurusan || '',
      v.tingkat || '',
      v.namaKelas || '',
      v.namaPelanggaran || '',
      v.kategoriPelanggaran || '',
      v.poin,
      v.keterangan || '',
      v.namaPetugas || ''
    ]);
    exportToCSV(`EXPORT_PELANGGARAN_${new Date().toISOString().split('T')[0]}`, headers, rows);
  };

  const handleExportPoinReport = () => {
    const headers = ['NIS', 'Nama Siswa', 'Jurusan', 'Tingkat', 'Kelas', 'Total Kasus Pelanggaran', 'Total Akumulasi Poin', 'Status Matriks Kedisiplinan'];
    const rows = filteredStudents.map(s => [
      s.nis,
      s.nama,
      s.namaJurusan || '',
      s.tingkat,
      s.namaKelas || '',
      s.totalPelanggaran || 0,
      s.totalPoin || 0,
      s.statusKedisiplinan || 'Normal'
    ]);
    exportToCSV(`LAPORAN_POIN_KEDISIPLINAN_${new Date().toISOString().split('T')[0]}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
            Laporan & Export Data Kedisiplinan
          </h2>
          <p className="text-xs text-slate-500">
            Generate rekapitulasi poin, cetak laporan resmi, dan export CSV/Excel berdasarkan filter aktif
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak Laporan</span>
          </button>

          <button
            onClick={handleExportPoinReport}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" />
            <span>Export Rekap Poin</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3 print:hidden">
        <h3 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <Filter className="h-4 w-4 text-indigo-600" />
          <span>Filter Parameter Laporan</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Jurusan</label>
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
                  {m.namaJurusan}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tingkat</label>
            <select
              value={filterTingkat}
              onChange={e => {
                setFilterTingkat(e.target.value);
                setFilterClass('');
              }}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Semua Tingkat</option>
              <option value="X">X</option>
              <option value="XI">XI</option>
              <option value="XII">XII</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kelas</label>
            <select
              value={filterClass}
              onChange={e => setFilterClass(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Semua Kelas</option>
              {classes
                .filter(k => (!filterMajor || k.jurusanId === filterMajor) && (!filterTingkat || k.tingkat === filterTingkat))
                .map(k => (
                  <option key={k.id} value={k.id}>
                    {k.namaKelas}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kategori Pelanggaran</label>
            <select
              value={filterKategori}
              onChange={e => setFilterKategori(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Semua Kategori</option>
              <option value="Ringan">Ringan</option>
              <option value="Sedang">Sedang</option>
              <option value="Berat">Berat</option>
            </select>
          </div>
        </div>
      </div>

      {/* Report Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-slate-400">Siswa Terfilter</p>
          <p className="text-2xl font-extrabold text-slate-800 mt-1">{filteredStudents.length} Siswa</p>
          <p className="text-[11px] text-slate-500 mt-1">Mengikuti kriteria filter aktif</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-slate-400">Total Transaksi Pelanggaran</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{filteredViolations.length} Kasus</p>
          <p className="text-[11px] text-slate-500 mt-1">Terverifikasi di Supabase</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-slate-400">Total Akumulasi Poin</p>
          <p className="text-2xl font-extrabold text-indigo-700 mt-1">{totalPoints} Pts</p>
          <p className="text-[11px] text-slate-500 mt-1">Jumlah poin sanksi</p>
        </div>
      </div>

      {/* Quick Export Actions */}
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <p className="text-xs font-bold text-indigo-950">Export Data Spesifik</p>
          <p className="text-[11px] text-indigo-700">Unduh data mentah ke CSV untuk spreadsheet lokal</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportStudents}
            className="rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
          >
            Export Master Siswa (.CSV)
          </button>

          <button
            onClick={handleExportViolations}
            className="rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
          >
            Export Transaksi Pelanggaran (.CSV)
          </button>
        </div>
      </div>

      {/* Main Printable Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden p-4 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-800">
            Rekapitulasi Poin Kedisiplinan Siswa
          </h3>
          <span className="text-xs text-slate-400">Diurutkan berdasarkan poin tertinggi</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
              <tr>
                <th className="py-2.5 px-3">No</th>
                <th className="py-2.5 px-3">NIS</th>
                <th className="py-2.5 px-3">Nama Siswa</th>
                <th className="py-2.5 px-3">Kelas / Jurusan</th>
                <th className="py-2.5 px-3 text-center">Jumlah Kasus</th>
                <th className="py-2.5 px-3 text-center">Total Poin</th>
                <th className="py-2.5 px-3">Status Matriks Kedisiplinan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {topViolators.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Tidak ada siswa memiliki poin pada filter ini.
                  </td>
                </tr>
              ) : (
                topViolators.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-2.5 px-3 font-bold text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{s.nis}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-800">{s.nama}</td>
                    <td className="py-2.5 px-3">{s.namaKelas} ({s.namaJurusan})</td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-600">{s.totalPelanggaran || 0}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-block rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-extrabold text-white">
                        {s.totalPoin || 0} Pts
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-block rounded px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        {s.statusKedisiplinan}
                      </span>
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
