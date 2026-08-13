import React from 'react';
import { Siswa, Pelanggaran, MasterPelanggaran, Pembinaan } from '../types';
import {
  Users,
  AlertTriangle,
  Award,
  ShieldAlert,
  Plus,
  ArrowRight,
  Database,
  CheckCircle,
  BarChart3
} from 'lucide-react';

interface DashboardViewProps {
  summaryData?: any;
  students?: Siswa[];
  masterViolations?: MasterPelanggaran[];
  violations?: Pelanggaran[];
  coachingList?: Pembinaan[];
  onNavigate?: (view: any) => void;
  onNavigateToViolation?: () => void;
  onNavigateToStudents?: () => void;
  onSelectStudentDetail?: (siswaId: string) => void;
  isLoading?: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  summaryData,
  students = [],
  masterViolations = [],
  violations = [],
  coachingList = [],
  onNavigate,
  onNavigateToViolation,
  onNavigateToStudents,
  onSelectStudentDetail,
  isLoading
}) => {
  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent"></div>
          <span className="text-xs font-semibold">Mengambil data realtime dari database Supabase...</span>
        </div>
      </div>
    );
  }

  const categoryCountMap: Record<string, number> = { Ringan: 0, Sedang: 0, Berat: 0 };
  violations.forEach(v => {
    const master = masterViolations.find(m => m.id === v.pelanggaranId);
    const cat = master?.kategori || 'Ringan';
    categoryCountMap[cat] = (categoryCountMap[cat] || 0) + 1;
  });
  const computedCategoryStats = [
    { name: 'Ringan', count: categoryCountMap.Ringan || 0 },
    { name: 'Sedang', count: categoryCountMap.Sedang || 0 },
    { name: 'Berat', count: categoryCountMap.Berat || 0 }
  ];

  const majorCountMap: Record<string, number> = {};
  violations.forEach(v => {
    const s = students.find(st => st.id === v.siswaId);
    const maj = s?.namaJurusan || 'Lainnya';
    majorCountMap[maj] = (majorCountMap[maj] || 0) + 1;
  });
  const computedMajorStats = Object.entries(majorCountMap).map(([name, count]) => ({ name, count }));

  const data = summaryData || {
    totalStudents: students.length,
    totalViolations: violations.length,
    totalPoints: students.reduce((acc, s) => acc + (s.totalPoin || s.poinTotal || 0), 0),
    warningCount: students.filter(s => {
      const p = s.totalPoin || s.poinTotal || 0;
      return p >= 20 && p < 60;
    }).length,
    coachingCount: coachingList.length,
    topViolators: [...students].sort((a, b) => (b.totalPoin || b.poinTotal || 0) - (a.totalPoin || a.poinTotal || 0)).slice(0, 5),
    majorStats: computedMajorStats,
    categoryStats: computedCategoryStats,
    recentViolations: [...violations].slice(-5).reverse()
  };

  const {
    totalStudents = 0,
    totalViolations = 0,
    totalPoints = 0,
    warningCount = 0,
    coachingCount = 0,
    topViolators = [],
    majorStats = [],
    categoryStats = [],
    recentViolations = []
  } = data;

  const handleNavViolation = onNavigateToViolation || (() => onNavigate?.('VIOLATIONS'));
  const handleNavStudents = onNavigateToStudents || (() => onNavigate?.('STUDENTS'));
  const handleSelectStudent = onSelectStudentDetail || (() => onNavigate?.('STUDENTS'));

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 uppercase tracking-tight">Ringkasan Kesiswaan</h2>
          <p className="text-xs text-slate-500">Data terupdate otomatis dari Supabase PostgreSQL Database</p>
        </div>
        <button
          onClick={handleNavViolation}
          className="px-4 py-2 bg-slate-800 text-white rounded text-xs font-medium hover:bg-slate-700 transition-colors flex items-center justify-center gap-2 shadow-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>+ Input Pelanggaran</span>
        </button>
      </div>

      {/* High Density Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Total Siswa</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-800">{totalStudents}</span>
            <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded font-bold">Aktif</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Total Pelanggaran</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-800">{totalViolations}</span>
            <span className="text-[10px] text-slate-500">Tercatat</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs border-l-4 border-l-blue-500">
          <p className="text-[10px] uppercase font-bold text-blue-600 tracking-wider mb-1">Total Poin Sanksi</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-800 font-mono">{totalPoints}</span>
            <span className="text-[10px] text-slate-500 font-medium">Akumulasi</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs border-l-4 border-l-amber-500">
          <p className="text-[10px] uppercase font-bold text-amber-600 tracking-wider mb-1">Peringatan Lisan</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-800">{warningCount}</span>
            <span className="text-[10px] text-slate-500 font-medium">Butuh SP</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs border-l-4 border-l-red-600 col-span-2 md:col-span-1">
          <p className="text-[10px] uppercase font-bold text-red-600 tracking-wider mb-1">Panggilan Ortu</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-800">{coachingCount}</span>
            <span className="text-[10px] text-slate-500 font-medium">Kritis</span>
          </div>
        </div>
      </div>

      {/* Main Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Violators Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-tight text-slate-700 font-mono">
              Top Poin Pelanggaran Siswa
            </h3>
            <button
              onClick={handleNavStudents}
              className="text-[10px] text-blue-600 font-bold hover:underline uppercase"
            >
              Lihat Semua Siswa →
            </button>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5">Nama Siswa</th>
                  <th className="px-4 py-2.5">Kelas</th>
                  <th className="px-4 py-2.5">Status Matriks</th>
                  <th className="px-4 py-2.5 text-right">Poin</th>
                  <th className="px-4 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {topViolators.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                      Belum ada data poin siswa.
                    </td>
                  </tr>
                ) : (
                  topViolators.map((s: Siswa) => {
                    const points = s.totalPoin || s.poinTotal || 0;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-sm font-bold text-slate-700">{s.nama}</p>
                          <p className="text-[10px] text-slate-400 uppercase font-mono">NIS: {s.nis}</p>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-slate-600">
                          {s.namaKelas}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              points >= 60
                                ? 'bg-red-100 text-red-700'
                                : points >= 30
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {s.statusKedisiplinan || 'OBSER VASI'}
                          </span>
                        </td>
                        <td
                          className={`px-4 py-3 text-right text-sm font-black font-mono ${
                            points >= 60
                              ? 'text-red-600'
                              : points >= 30
                              ? 'text-amber-600'
                              : 'text-blue-600'
                          }`}
                        >
                          {points}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleSelectStudent(s.id)}
                            className="text-xs text-slate-500 font-bold border border-slate-200 rounded px-2 py-1 hover:bg-slate-100 hover:text-slate-800 transition-all"
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Stats & Audit Logs */}
        <div className="flex flex-col gap-6">
          {/* Dark Stat Box */}
          <div className="bg-slate-800 rounded-xl p-5 text-white flex flex-col gap-4 shadow-lg">
            <h3 className="text-xs font-bold uppercase tracking-widest text-blue-400">
              Statistik Kategori
            </h3>
            <div className="space-y-3">
              {categoryStats.map((c: any) => {
                const count = c.count || 0;
                const percent = totalViolations > 0 ? Math.round((count / totalViolations) * 100) : 0;
                const isBerat = c.name === 'Berat';
                const isSedang = c.name === 'Sedang';

                return (
                  <div key={c.name}>
                    <div className="flex justify-between text-[11px] mb-1 font-bold">
                      <span>{c.name}</span>
                      <span>{percent}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          isBerat ? 'bg-red-500' : isSedang ? 'bg-amber-400' : 'bg-blue-400'
                        }`}
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* White Audit Log Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex-1 p-5">
            <h3 className="text-xs font-bold uppercase tracking-tight text-slate-700 mb-4">
              Audit Aktivitas Terakhir
            </h3>
            <div className="space-y-3.5">
              {recentViolations.slice(0, 3).map((v: Pelanggaran) => (
                <div key={v.id} className="flex gap-3">
                  <div className="w-1 h-8 bg-blue-500 rounded-full shrink-0"></div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-700 line-clamp-1">
                      {v.namaSiswa} - {v.namaPelanggaran}
                    </p>
                    <p className="text-[10px] text-slate-400 uppercase font-mono">
                      Poin: +{v.poin} • {v.tanggal}
                    </p>
                  </div>
                </div>
              ))}
              {recentViolations.length === 0 && (
                <p className="text-xs text-slate-400">Belum ada aktivitas tercatat.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
