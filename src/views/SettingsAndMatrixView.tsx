import React, { useState, useEffect } from 'react';
import { MatriksStatus, UserRole } from '../types';
import { Sliders, Save, Plus, Trash2, Database, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface SettingsAndMatrixViewProps {
  matrixList: MatriksStatus[];
  settingsData: any;
  userRole: UserRole;
  onSaveMatrix: (items: MatriksStatus[]) => Promise<boolean>;
  onSaveSettings: (settings: Record<string, string>) => Promise<boolean>;
}

export const SettingsAndMatrixView: React.FC<SettingsAndMatrixViewProps> = ({
  matrixList,
  settingsData,
  userRole,
  onSaveMatrix,
  onSaveSettings
}) => {
  const [matrixState, setMatrixState] = useState<MatriksStatus[]>(matrixList);
  const [settingsForm, setSettingsForm] = useState({
    APP_NAME: 'SMART POINT SISWA',
    SCHOOL_NAME: 'SMK NEGERI 1 TEKNOLOGI & INDUSTRI',
    ACADEMIC_YEAR: '2025/2026',
    SEMESTER: 'Ganjil',
    SHEET_ID: '1A2b3C4d5E6f7G8h9I0j_SMART_POINT_SISWA_DB'
  });

  const [savingMatrix, setSavingMatrix] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    if (matrixList) setMatrixState(matrixList);
  }, [matrixList]);

  useEffect(() => {
    if (settingsData) {
      setSettingsForm({
        APP_NAME: settingsData.appName || 'SMART POINT SISWA',
        SCHOOL_NAME: settingsData.schoolName || 'SMK NEGERI 1 TEKNOLOGI & INDUSTRI',
        ACADEMIC_YEAR: settingsData.academicYear || '2025/2026',
        SEMESTER: settingsData.semester || 'Ganjil',
        SHEET_ID: settingsData.sheetId || '1A2b3C4d5E6f7G8h9I0j_SMART_POINT_SISWA_DB'
      });
    }
  }, [settingsData]);

  const handleMatrixChange = (index: number, field: keyof MatriksStatus, val: any) => {
    const updated = [...matrixState];
    updated[index] = { ...updated[index], [field]: val };
    setMatrixState(updated);
  };

  const handleAddMatrixRow = () => {
    const maxOrder = matrixState.reduce((acc, curr) => Math.max(acc, curr.order || 0), 0);
    const newRow: MatriksStatus = {
      id: `MTR-${Date.now().toString().slice(-4)}`,
      poinMin: 80,
      poinMax: 100,
      statusKedisiplinan: 'Status Baru',
      tipeTindakan: 'Tindakan Sanksi',
      keterangan: 'Aturan khusus',
      order: maxOrder + 1
    };
    setMatrixState([...matrixState, newRow]);
  };

  const handleDeleteMatrixRow = (index: number) => {
    if (matrixState.length <= 1) {
      alert('Matriks status harus memiliki minimal 1 aturan!');
      return;
    }
    const updated = matrixState.filter((_, idx) => idx !== index);
    setMatrixState(updated);
  };

  const handleSaveMatrixSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMatrix(true);
    await onSaveMatrix(matrixState);
    setSavingMatrix(false);
  };

  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    await onSaveSettings(settingsForm);
    setSavingSettings(false);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
          Matriks Aturan Status Kedisiplinan & Setting Sistem
        </h2>
        <p className="text-xs text-slate-500">
          Aturan matriks poin dan parameter sistem basis data Supabase
        </p>
      </div>

      {/* Matriks Status Rules Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-indigo-600" />
              <span>Matriks Aturan Status Kedisiplinan Siswa</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Perubahan matriks di bawah ini langsung merubah evaluasi status seluruh siswa di database
            </p>
          </div>

          {userRole === 'ADMIN' && (
            <button
              type="button"
              onClick={handleAddMatrixRow}
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Aturan Threshold</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSaveMatrixSubmit} className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-2.5 px-3">Rentang Poin Min - Max</th>
                  <th className="py-2.5 px-3">Status Kedisiplinan</th>
                  <th className="py-2.5 px-3">Tipe Tindakan Sanksi / Pembinaan</th>
                  <th className="py-2.5 px-3">Keterangan</th>
                  <th className="py-2.5 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {matrixState.map((m, idx) => (
                  <tr key={m.id || idx}>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          value={m.poinMin}
                          onChange={e => handleMatrixChange(idx, 'poinMin', Number(e.target.value))}
                          className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-800 text-center"
                        />
                        <span className="text-slate-400 font-bold">–</span>
                        <input
                          type="number"
                          value={m.poinMax}
                          onChange={e => handleMatrixChange(idx, 'poinMax', Number(e.target.value))}
                          className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-800 text-center"
                        />
                        <span className="text-[10px] text-slate-400">Pts</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={m.statusKedisiplinan}
                        onChange={e => handleMatrixChange(idx, 'statusKedisiplinan', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-800"
                      />
                    </td>

                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={m.tipeTindakan}
                        onChange={e => handleMatrixChange(idx, 'tipeTindakan', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700"
                      />
                    </td>

                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={m.keterangan || ''}
                        onChange={e => handleMatrixChange(idx, 'keterangan', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-500"
                      />
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      {userRole === 'ADMIN' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMatrixRow(idx)}
                          className="rounded p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {userRole === 'ADMIN' && (
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingMatrix}
                className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{savingMatrix ? 'Menyimpan Matriks...' : 'Simpan Matriks Kedisiplinan'}</span>
              </button>
            </div>
          )}
        </form>
      </div>

      {/* System Settings Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Database className="h-4 w-4 text-emerald-600" />
          <span>Pengaturan Sistem & Database Supabase</span>
        </h3>

        <form onSubmit={handleSaveSettingsSubmit} className="space-y-4 max-w-2xl">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nama Aplikasi</label>
            <input
              type="text"
              value={settingsForm.APP_NAME}
              onChange={e => setSettingsForm({ ...settingsForm, APP_NAME: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nama Instansi Sekolah</label>
            <input
              type="text"
              value={settingsForm.SCHOOL_NAME}
              onChange={e => setSettingsForm({ ...settingsForm, SCHOOL_NAME: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tahun Ajaran Aktif</label>
              <input
                type="text"
                value={settingsForm.ACADEMIC_YEAR}
                onChange={e => setSettingsForm({ ...settingsForm, ACADEMIC_YEAR: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Semester Aktif</label>
              <input
                type="text"
                value={settingsForm.SEMESTER}
                onChange={e => setSettingsForm({ ...settingsForm, SEMESTER: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Supabase Database Storage Engine</label>
            <input
              type="text"
              readOnly
              value={settingsForm.SHEET_ID || 'Supabase PostgreSQL (Realtime Engine Active)'}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-slate-800 bg-slate-50"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Data tersimpan secara aman pada database Supabase PostgreSQL dengan proteksi Row Level Security (RLS).
            </p>
          </div>

          {userRole === 'ADMIN' && (
            <div className="pt-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-emerald-200 hover:bg-emerald-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Sistem'}</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
