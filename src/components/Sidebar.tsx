import React from 'react';
import { UserRole, ViewMode } from '../types';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Building2,
  AlertTriangle,
  FileSpreadsheet,
  Eye,
  BookOpen,
  FileText,
  Sliders,
  UserCheck,
  Database,
  History
} from 'lucide-react';

export type NavTab =
  | 'dashboard'
  | 'students'
  | 'majors'
  | 'classes'
  | 'master-violations'
  | 'violations'
  | 'monitoring'
  | 'coaching'
  | 'reports'
  | 'matrix-settings'
  | 'users'
  | 'backup'
  | 'audit-log';

interface SidebarProps {
  activeTab?: NavTab;
  setActiveTab?: (tab: NavTab) => void;
  currentView?: ViewMode;
  onSelectView?: (view: ViewMode) => void;
  userRole: UserRole;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentView,
  onSelectView,
  userRole
}) => {
  const isAdmin = userRole === 'ADMIN';

  const navItems: { id: NavTab; label: string; icon: React.ReactNode; adminOnly?: boolean; category?: string }[] = [
    { id: 'dashboard', label: 'Dashboard Utama', icon: <LayoutDashboard className="h-4 w-4" />, category: 'MENU UTAMA' },
    { id: 'students', label: 'Data Siswa', icon: <Users className="h-4 w-4" />, category: 'MENU UTAMA' },
    { id: 'violations', label: 'Pencatatan Pelanggaran', icon: <FileSpreadsheet className="h-4 w-4" />, category: 'KEDISIPLINAN' },
    { id: 'monitoring', label: 'Monitoring Poin Siswa', icon: <Eye className="h-4 w-4" />, category: 'KEDISIPLINAN' },
    { id: 'coaching', label: 'Pembinaan Siswa', icon: <BookOpen className="h-4 w-4" />, category: 'KEDISIPLINAN' },
    { id: 'reports', label: 'Laporan & Export', icon: <FileText className="h-4 w-4" />, category: 'KEDISIPLINAN' },

    // Master Data (Admin Only)
    { id: 'majors', label: 'Master Jurusan', icon: <GraduationCap className="h-4 w-4" />, adminOnly: true, category: 'MASTER DATA' },
    { id: 'classes', label: 'Master Kelas', icon: <Building2 className="h-4 w-4" />, adminOnly: true, category: 'MASTER DATA' },
    { id: 'master-violations', label: 'Master Pelanggaran', icon: <AlertTriangle className="h-4 w-4" />, adminOnly: true, category: 'MASTER DATA' },

    // Administration
    { id: 'matrix-settings', label: 'Matriks & Setting Sistem', icon: <Sliders className="h-4 w-4" />, adminOnly: true, category: 'PENGATURAN' },
    { id: 'users', label: 'Kelola User', icon: <UserCheck className="h-4 w-4" />, adminOnly: true, category: 'PENGATURAN' },
    { id: 'backup', label: 'Backup Database', icon: <Database className="h-4 w-4" />, adminOnly: true, category: 'PENGATURAN' },
    { id: 'audit-log', label: 'Audit Log', icon: <History className="h-4 w-4" />, adminOnly: true, category: 'PENGATURAN' }
  ];

  const categories = Array.from(new Set(navItems.map(i => i.category || 'LAINNYA')));

  const handleItemClick = (itemId: NavTab) => {
    if (setActiveTab) {
      setActiveTab(itemId);
    }

    if (onSelectView) {
      const viewMap: Record<string, ViewMode> = {
        'dashboard': 'DASHBOARD',
        'students': 'STUDENTS',
        'violations': 'VIOLATIONS',
        'monitoring': 'STUDENTS',
        'coaching': 'COACHING',
        'reports': 'REPORTS',
        'majors': 'MAJORS',
        'classes': 'CLASSES',
        'master-violations': 'MASTER_VIOLATIONS',
        'matrix-settings': 'SETTINGS',
        'users': 'USERS',
        'backup': 'BACKUP',
        'audit-log': 'AUDIT_LOG'
      };
      const view = viewMap[itemId] || 'DASHBOARD';
      onSelectView(view);
    }
  };

  const isItemActive = (itemId: NavTab) => {
    if (activeTab) return activeTab === itemId;
    if (currentView) {
      const viewMap: Record<string, ViewMode> = {
        'dashboard': 'DASHBOARD',
        'students': 'STUDENTS',
        'violations': 'VIOLATIONS',
        'monitoring': 'STUDENTS',
        'coaching': 'COACHING',
        'reports': 'REPORTS',
        'majors': 'MAJORS',
        'classes': 'CLASSES',
        'master-violations': 'MASTER_VIOLATIONS',
        'matrix-settings': 'SETTINGS',
        'users': 'USERS',
        'backup': 'BACKUP',
        'audit-log': 'AUDIT_LOG'
      };
      return viewMap[itemId] === currentView;
    }
    return false;
  };

  return (
    <aside className="w-64 flex-shrink-0 bg-slate-900 text-slate-300 flex flex-col min-h-screen">
      {/* Sidebar Header */}
      <div className="p-5 flex items-center gap-3 border-b border-slate-800 shrink-0">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white text-base shadow-xs">
          S
        </div>
        <div>
          <h1 className="text-sm font-bold text-white leading-none uppercase tracking-tight">Smart Point</h1>
          <p className="text-[10px] text-slate-500 font-mono mt-0.5">v1.0.0 Production</p>
        </div>
      </div>

      <nav className="flex-1 py-4 px-3 space-y-4 overflow-y-auto">
        {categories.map(cat => {
          const itemsInCat = navItems.filter(item => {
            if (item.category !== cat) return false;
            if (item.adminOnly && !isAdmin) return false;
            return true;
          });

          if (itemsInCat.length === 0) return null;

          return (
            <div key={cat} className="space-y-1">
              <div className="text-[10px] font-semibold text-slate-500 px-3 py-1 uppercase tracking-wider">
                {cat}
              </div>
              {itemsInCat.map(item => {
                const isActive = isItemActive(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item.id)}
                    className={`flex w-full items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                      isActive
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 bg-slate-900/50 shrink-0">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
            {isAdmin ? 'AD' : 'KS'}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-xs font-semibold text-white truncate">
              {userRole === 'ADMIN' ? 'Administrator' : 'Petugas Piket'}
            </p>
            <p className="text-[10px] text-slate-500">{userRole === 'ADMIN' ? 'Super Admin' : 'Kesiswaan'}</p>
          </div>
        </div>
        <div className="text-[10px] font-mono text-slate-500 mt-2 border-t border-slate-800/80 pt-2">
          Backend Engine: PostgreSQL Supabase
        </div>
      </div>
    </aside>
  );
};
