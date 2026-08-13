import React, { useState } from 'react';
import { BackupLog, UserRole } from '../types';
import { Database, Download, Upload, CheckCircle2, Folder, RefreshCw, HardDrive } from 'lucide-react';

interface BackupViewProps {
  backupLogs: BackupLog[];
  userRole: UserRole;
  onCreateBackup: () => Promise<boolean>;
  onRestoreBackup: (jsonContent: any) => Promise<boolean>;
}

export const BackupView: React.FC<BackupViewProps> = ({
  backupLogs,
  userRole,
  onCreateBackup,
  onRestoreBackup
}) => {
  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const handleCreateBackupClick = async () => {
    setCreating(true);
    await onCreateBackup();
    setCreating(false);
  };

  const handleFileRestoreUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async event => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (confirm(`Apakah Anda yakin ingin melakukan RESTORE database dari file ${file.name}? Seluruh data Supabase saat ini akan ditimpa.`)) {
          setRestoring(true);
          await onRestoreBackup(json);
          setRestoring(false);
        }
      } catch (err) {
        alert('File JSON tidak valid atau terkorupsi!');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
            Backup & Restore Database Supabase
          </h2>
          <p className="text-xs text-slate-500">
            Pencadangan file fisik dan cadangan terenkripsi basis data PostgreSQL
          </p>
        </div>

        {userRole === 'ADMIN' && (
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-50">
              <Upload className="h-4 w-4 text-slate-500" />
              <span>Restore Data (.JSON)</span>
              <input
                type="file"
                accept=".json"
                onChange={handleFileRestoreUpload}
                className="hidden"
              />
            </label>

            <button
              onClick={handleCreateBackupClick}
              disabled={creating}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50"
            >
              <Database className="h-4 w-4" />
              <span>{creating ? 'Membuat Backup...' : 'Buat Backup Sekarang'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Info Card */}
      <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-blue-50 to-indigo-50 p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-indigo-900 font-bold text-sm">
          <Folder className="h-5 w-5 text-indigo-600" />
          <span>Direktori Storage Cadangan Database</span>
        </div>
        <p className="text-xs text-indigo-800 max-w-2xl">
          Setiap sesi backup menghasilkan salinan terenkripsi dari PostgreSQL Supabase Single Source of Truth ke direktori penyimpanan terisolasi{' '}
          <code className="bg-indigo-100 px-1.5 py-0.5 rounded text-indigo-900 font-mono font-bold">
            Supabase_Backups/
          </code>.
        </p>
      </div>

      {/* History Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-800">
            Riwayat Pencadangan Database ({backupLogs.length} File)
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Waktu Backup</th>
                <th className="py-3 px-4">Nama File Cadangan</th>
                <th className="py-3 px-4">File ID Cadangan</th>
                <th className="py-3 px-4">Ukuran File</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Path Storage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {backupLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Belum ada riwayat backup.
                  </td>
                </tr>
              ) : (
                backupLogs.map(b => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-semibold text-slate-600 whitespace-nowrap">
                      {new Date(b.timestamp).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800">{b.filename}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{b.fileId}</td>
                    <td className="py-3 px-4 font-bold text-indigo-700">{b.size}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" />
                        {b.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 max-w-xs truncate">
                      {b.googleDrivePath}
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
