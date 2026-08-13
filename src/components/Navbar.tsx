import React from 'react';
import { User } from '../types';
import { Database, ShieldCheck, LogOut } from 'lucide-react';

interface NavbarProps {
  currentUser: User | null;
  onLogout?: () => void;
  appName?: string;
  schoolName?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onLogout,
  appName = 'SMART POINT SISWA',
  schoolName = 'SMK NEGERI 1 TEKNOLOGI & INDUSTRI'
}) => {
  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8 shrink-0">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 font-bold text-white shadow-xs">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-sm sm:text-base font-bold uppercase tracking-tight text-slate-800">
            {appName}
          </h1>
          <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
            {schoolName}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Database Status Badge */}
        <div className="hidden items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 md:flex font-mono">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
          </span>
          <Database className="h-3.5 w-3.5 text-emerald-600" />
          <span>Supabase Active</span>
        </div>

        {/* User Info & Role Badge */}
        {currentUser && (
          <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3 sm:pl-4">
            <div className="hidden text-right text-xs sm:block">
              <p className="font-bold text-slate-800 text-xs leading-tight">{currentUser.nama}</p>
              <div className="flex items-center justify-end gap-1.5">
                <span
                  className={`inline-block rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                    currentUser.role === 'ADMIN'
                      ? 'bg-slate-800 text-white'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {currentUser.role}
                </span>
              </div>
            </div>

            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-white text-xs font-bold">
              {currentUser.role === 'ADMIN' ? 'AD' : 'KS'}
            </div>

            {onLogout && (
              <button
                onClick={onLogout}
                title="Logout"
                className="flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline text-[11px] uppercase">Exit</span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
