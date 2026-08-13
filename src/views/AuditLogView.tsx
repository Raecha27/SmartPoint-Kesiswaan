import React, { useState } from 'react';
import { AuditLog } from '../types';
import { History, Search, Shield } from 'lucide-react';

interface AuditLogViewProps {
  logs: AuditLog[];
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({ logs }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = logs.filter(l => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const userStr = (l.user || l.namaUser || l.userId || '').toLowerCase();
    const actionStr = (l.action || '').toLowerCase();
    const detailsStr = (l.details || l.description || '').toLowerCase();
    return userStr.includes(q) || actionStr.includes(q) || detailsStr.includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
            Audit Log Aktivitas Pengguna & Sistem
          </h2>
          <p className="text-xs text-slate-500">
            Seluruh jejak transaksi, penambahan, pengubahan, dan penghapusan data tersimpan di sheet AUDIT_LOG
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari user, aksi, atau detail..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
            <tr>
              <th className="py-3 px-4">Waktu & Tanggal</th>
              <th className="py-3 px-4">User / Pengguna</th>
              <th className="py-3 px-4">Aksi Perubahan</th>
              <th className="py-3 px-4">Rincian Detail Transaksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-slate-400">
                  Belum ada log aktivitas tercatat.
                </td>
              </tr>
            ) : (
              filteredLogs.map(l => (
                <tr key={l.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-600 whitespace-nowrap">
                    {new Date(l.timestamp).toLocaleString('id-ID')}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-800">
                    {l.user || l.namaUser || l.userId}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                        l.action.includes('HAPUS')
                          ? 'bg-rose-100 text-rose-800'
                          : l.action.includes('TAMBAH')
                          ? 'bg-emerald-100 text-emerald-800'
                          : l.action.includes('EDIT') || l.action.includes('UPDATE')
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}
                    >
                      {l.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                    {l.details || l.description}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
