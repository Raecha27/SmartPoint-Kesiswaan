import React, { useState, useEffect, useCallback } from 'react';
import {
  User,
  Siswa,
  Jurusan,
  Kelas,
  MasterPelanggaran,
  Pelanggaran,
  MatriksStatus,
  Pembinaan,
  AuditLog,
  BackupLog,
  ViewMode
} from './types';
import { api } from './lib/api';
import { supabase } from './lib/supabase';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Toast, ToastMessage } from './components/Toast';

import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { StudentsView } from './views/StudentsView';
import { MajorsView } from './views/MajorsView';
import { ClassesView } from './views/ClassesView';
import { MasterViolationsView } from './views/MasterViolationsView';
import { ViolationTransactionView } from './views/ViolationTransactionView';
import { CoachingView } from './views/CoachingView';
import { ReportsView } from './views/ReportsView';
import { UsersView } from './views/UsersView';
import { SettingsAndMatrixView } from './views/SettingsAndMatrixView';
import { BackupView } from './views/BackupView';
import { AuditLogView } from './views/AuditLogView';

import { StudentDetailModal } from './views/StudentDetailModal';

const ADMIN_ONLY_VIEWS: ViewMode[] = [
  'MAJORS',
  'CLASSES',
  'MASTER_VIOLATIONS',
  'SETTINGS',
  'USERS',
  'BACKUP',
  'AUDIT_LOG'
];

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

  const [currentView, setCurrentView] = useState<ViewMode>('DASHBOARD');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // State Collections
  const [students, setStudents] = useState<Siswa[]>([]);
  const [majors, setMajors] = useState<Jurusan[]>([]);
  const [classes, setClasses] = useState<Kelas[]>([]);
  const [masterViolations, setMasterViolations] = useState<MasterPelanggaran[]>([]);
  const [violations, setViolations] = useState<Pelanggaran[]>([]);
  const [matrixList, setMatrixList] = useState<MatriksStatus[]>([]);
  const [coachingList, setCoachingList] = useState<Pembinaan[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [backupLogs, setBackupLogs] = useState<BackupLog[]>([]);
  const [settingsData, setSettingsData] = useState<any>(null);

  // Modal States
  const [selectedStudentForDetail, setSelectedStudentForDetail] = useState<Siswa | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Toast Helper
  const addToast = (type: 'success' | 'error' | 'info', message: string) => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, type, message }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Check Active Session on Mount & Subscribe to Auth Changes
  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      try {
        const res = await api.getCurrentUser();
        if (mounted && res.success && res.data) {
          setCurrentUser(res.data);
        } else if (mounted) {
          setCurrentUser(null);
        }
      } catch (e) {
        if (mounted) setCurrentUser(null);
      } finally {
        if (mounted) setLoadingSession(false);
      }
    };

    checkSession();

    if (supabase) {
      const { data: authListener } = supabase.auth.onAuthStateChange(async (event) => {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          const res = await api.getCurrentUser();
          if (res.success && res.data) {
            setCurrentUser(res.data);
          } else {
            setCurrentUser(null);
          }
        } else if (event === 'SIGNED_OUT') {
          setCurrentUser(null);
        }
      });

      return () => {
        mounted = false;
        authListener?.subscription?.unsubscribe();
      };
    } else {
      setLoadingSession(false);
    }
  }, []);

  // Fetch All Data from Supabase
  const loadAllData = useCallback(async () => {
    if (!currentUser) return;

    try {
      const [
        studentsRes,
        majorsRes,
        classesRes,
        masterRes,
        violationsRes,
        matrixRes,
        coachingRes,
        usersRes,
        auditRes,
        backupRes,
        settingsRes
      ] = await Promise.all([
        api.getStudents(),
        api.getMajors(),
        api.getClasses(),
        api.getMasterViolations(),
        api.getViolations(),
        api.getMatrix(),
        api.getCoachingList(),
        currentUser.role === 'ADMIN' ? api.getUsers() : Promise.resolve({ success: true, data: [] }),
        currentUser.role === 'ADMIN' ? api.getAuditLogs() : Promise.resolve({ success: true, data: [] }),
        currentUser.role === 'ADMIN' ? api.getBackups() : Promise.resolve({ success: true, data: [] }),
        api.getSettings()
      ]);

      if (studentsRes.success && studentsRes.data) setStudents(studentsRes.data);
      if (majorsRes.success && majorsRes.data) setMajors(majorsRes.data);
      if (classesRes.success && classesRes.data) setClasses(classesRes.data);
      if (masterRes.success && masterRes.data) setMasterViolations(masterRes.data);
      if (violationsRes.success && violationsRes.data) setViolations(violationsRes.data);
      if (matrixRes.success && matrixRes.data) setMatrixList(matrixRes.data);
      if (coachingRes.success && coachingRes.data) setCoachingList(coachingRes.data);
      if (usersRes.success && usersRes.data) setUsers(usersRes.data);
      if (auditRes.success && auditRes.data) setAuditLogs(auditRes.data);
      if (backupRes.success && backupRes.data) setBackupLogs(backupRes.data);
      if (settingsRes.success && settingsRes.data) setSettingsData(settingsRes.data);
    } catch (err) {
      console.error('Gagal memuat data dari Supabase:', err);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      loadAllData();
    }
  }, [currentUser, loadAllData]);

  // Auth Handlers
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setCurrentView('DASHBOARD');
  };

  const handleLogout = async () => {
    await api.logout();
    setCurrentUser(null);
    addToast('info', 'Anda telah keluar dari aplikasi');
  };

  const handleSelectView = (view: ViewMode) => {
    if (currentUser?.role !== 'ADMIN' && ADMIN_ONLY_VIEWS.includes(view)) {
      addToast('error', 'Akses Ditolak: Modul ini hanya dapat diakses oleh ADMIN Kesiswaan.');
      setCurrentView('DASHBOARD');
      return;
    }
    setCurrentView(view);
  };

  if (loadingSession) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-mono tracking-wider uppercase text-slate-400">
            Memuat Sesi Supabase Auth...
          </span>
        </div>
      </div>
    );
  }

  // If not logged in, render LoginView
  if (!currentUser) {
    return (
      <>
        <Toast toasts={toasts} onClose={removeToast} />
        <LoginView onLoginSuccess={handleLoginSuccess} addToast={addToast} />
      </>
    );
  }

  // Handlers for Students
  const handleAddStudent = async (data: Partial<Siswa>) => {
    const res = await api.createStudent(data);
    if (res.success) {
      addToast('success', res.message || 'Siswa berhasil ditambahkan');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menambahkan siswa');
      return false;
    }
  };

  const handleUpdateStudent = async (id: string, data: Partial<Siswa>) => {
    const res = await api.updateStudent(id, data);
    if (res.success) {
      addToast('success', res.message || 'Data siswa berhasil diperbarui');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal memperbarui data siswa');
      return false;
    }
  };

  const handleDeleteStudent = async (id: string) => {
    const res = await api.deleteStudent(id);
    if (res.success) {
      addToast('success', 'Siswa berhasil dihapus dari Supabase');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menghapus siswa');
      return false;
    }
  };

  // Handlers for Majors
  const handleAddMajor = async (data: Partial<Jurusan>) => {
    const res = await api.createMajor(data);
    if (res.success) {
      addToast('success', 'Jurusan berhasil ditambahkan');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menambahkan jurusan');
      return false;
    }
  };

  const handleUpdateMajor = async (id: string, data: Partial<Jurusan>) => {
    const res = await api.updateMajor(id, data);
    if (res.success) {
      addToast('success', 'Jurusan berhasil diperbarui');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal memperbarui jurusan');
      return false;
    }
  };

  const handleDeleteMajor = async (id: string) => {
    const res = await api.deleteMajor(id);
    if (res.success) {
      addToast('success', 'Jurusan berhasil dihapus');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menghapus jurusan');
      return false;
    }
  };

  // Handlers for Classes
  const handleAddClass = async (data: Partial<Kelas>) => {
    const res = await api.createClass(data);
    if (res.success) {
      addToast('success', 'Kelas berhasil ditambahkan');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menambahkan kelas');
      return false;
    }
  };

  const handleUpdateClass = async (id: string, data: Partial<Kelas>) => {
    const res = await api.updateClass(id, data);
    if (res.success) {
      addToast('success', 'Kelas berhasil diperbarui');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal memperbarui kelas');
      return false;
    }
  };

  const handleDeleteClass = async (id: string) => {
    const res = await api.deleteClass(id);
    if (res.success) {
      addToast('success', 'Kelas berhasil dihapus');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menghapus kelas');
      return false;
    }
  };

  // Handlers for Master Violations
  const handleAddMasterViolation = async (data: Partial<MasterPelanggaran>) => {
    const res = await api.createMasterViolation(data);
    if (res.success) {
      addToast('success', 'Master Pelanggaran berhasil ditambahkan');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menambahkan jenis pelanggaran');
      return false;
    }
  };

  const handleUpdateMasterViolation = async (id: string, data: Partial<MasterPelanggaran>) => {
    const res = await api.updateMasterViolation(id, data);
    if (res.success) {
      addToast('success', 'Master Pelanggaran berhasil diperbarui');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal memperbarui master pelanggaran');
      return false;
    }
  };

  const handleDeleteMasterViolation = async (id: string) => {
    const res = await api.deleteMasterViolation(id);
    if (res.success) {
      addToast('success', 'Master Pelanggaran berhasil dihapus');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menghapus master pelanggaran');
      return false;
    }
  };

  // Handlers for Violations Transaction
  const handleSaveViolation = async (data: {
    siswaId: string;
    pelanggaranId: string;
    tanggal: string;
    keterangan: string;
  }) => {
    const res = await api.createViolation(data);
    if (res.success) {
      addToast('success', res.message || 'Transaksi Pelanggaran berhasil dicatat di Supabase!');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal mencatat transaksi pelanggaran');
      return false;
    }
  };

  const handleDeleteViolation = async (id: string) => {
    const res = await api.deleteViolation(id);
    if (res.success) {
      addToast('success', 'Transaksi Pelanggaran dibatalkan. Poin siswa berhasil disesuaikan!');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal membatalkan transaksi pelanggaran');
      return false;
    }
  };

  // Handlers for Coaching
  const handleAddCoaching = async (data: Partial<Pembinaan>) => {
    const res = await api.createCoaching(data);
    if (res.success) {
      addToast('success', 'Sesi Pembinaan berhasil dicatat ke Supabase');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal mencatat sesi pembinaan');
      return false;
    }
  };

  // Handlers for Matrix
  const handleSaveMatrix = async (items: MatriksStatus[]) => {
    const res = await api.updateMatrix(items);
    if (res.success) {
      addToast('success', 'Matriks Status Kedisiplinan diperbarui di Supabase!');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menyimpan matriks status');
      return false;
    }
  };

  // Handlers for Users
  const handleAddUser = async (data: Partial<User>) => {
    const res = await api.createUser(data);
    if (res.success) {
      addToast('success', 'User berhasil ditambahkan');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menambahkan user');
      return false;
    }
  };

  const handleUpdateUser = async (id: string, data: Partial<User>) => {
    const res = await api.updateUser(id, data);
    if (res.success) {
      addToast('success', 'Data user berhasil diperbarui');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal memperbarui user');
      return false;
    }
  };

  const handleDeleteUser = async (id: string) => {
    const res = await api.deleteUser(id);
    if (res.success) {
      addToast('success', 'User berhasil dihapus');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menghapus user');
      return false;
    }
  };

  // Handlers for Settings & Backup
  const handleSaveSettings = async (settings: Record<string, string>) => {
    const res = await api.saveSettings(settings);
    if (res.success) {
      addToast('success', 'Pengaturan sistem berhasil disimpan');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal menyimpan pengaturan');
      return false;
    }
  };

  const handleCreateBackup = async () => {
    const res = await api.createBackup();
    if (res.success) {
      addToast('success', `Backup database berhasil dibuat: ${res.data?.filename}`);
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal membuat backup');
      return false;
    }
  };

  const handleRestoreBackup = async (jsonContent: any) => {
    const res = await api.restoreBackup(jsonContent);
    if (res.success) {
      addToast('success', 'Database berhasil di-restore dari file cadangan!');
      loadAllData();
      return true;
    } else {
      addToast('error', res.message || 'Gagal melakukan restore');
      return false;
    }
  };

  const handleOpenStudentDetail = (siswa: Siswa) => {
    setSelectedStudentForDetail(siswa);
    setIsDetailModalOpen(true);
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-sans text-slate-800 antialiased">
      <Toast toasts={toasts} onClose={removeToast} />

      <Sidebar
        currentView={currentView}
        onSelectView={handleSelectView}
        userRole={currentUser.role}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar
          currentUser={currentUser}
          onLogout={handleLogout}
        />

        <main className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6">
          {currentView === 'DASHBOARD' && (
            <DashboardView
              students={students}
              masterViolations={masterViolations}
              violations={violations}
              coachingList={coachingList}
              onNavigate={handleSelectView}
            />
          )}

          {currentView === 'STUDENTS' && (
            <StudentsView
              students={students}
              majors={majors}
              classes={classes}
              userRole={currentUser.role}
              onAddStudent={handleAddStudent}
              onUpdateStudent={handleUpdateStudent}
              onDeleteStudent={handleDeleteStudent}
              onOpenDetail={handleOpenStudentDetail}
              onRefresh={loadAllData}
            />
          )}

          {currentView === 'MAJORS' && currentUser.role === 'ADMIN' && (
            <MajorsView
              majors={majors}
              userRole={currentUser.role}
              onAddMajor={handleAddMajor}
              onUpdateMajor={handleUpdateMajor}
              onDeleteMajor={handleDeleteMajor}
            />
          )}

          {currentView === 'CLASSES' && currentUser.role === 'ADMIN' && (
            <ClassesView
              classes={classes}
              majors={majors}
              userRole={currentUser.role}
              onAddClass={handleAddClass}
              onUpdateClass={handleUpdateClass}
              onDeleteClass={handleDeleteClass}
            />
          )}

          {currentView === 'MASTER_VIOLATIONS' && currentUser.role === 'ADMIN' && (
            <MasterViolationsView
              masterViolations={masterViolations}
              userRole={currentUser.role}
              onAddMasterViolation={handleAddMasterViolation}
              onUpdateMasterViolation={handleUpdateMasterViolation}
              onDeleteMasterViolation={handleDeleteMasterViolation}
            />
          )}

          {currentView === 'VIOLATIONS' && (
            <ViolationTransactionView
              students={students}
              masterViolations={masterViolations}
              violations={violations}
              userRole={currentUser.role}
              onSaveViolation={handleSaveViolation}
              onDeleteViolation={handleDeleteViolation}
            />
          )}

          {currentView === 'COACHING' && (
            <CoachingView
              coachingList={coachingList}
              students={students}
              userRole={currentUser.role}
              onAddCoaching={handleAddCoaching}
            />
          )}

          {currentView === 'REPORTS' && (
            <ReportsView
              students={students}
              majors={majors}
              classes={classes}
              violations={violations}
              masterViolations={masterViolations}
            />
          )}

          {currentView === 'USERS' && currentUser.role === 'ADMIN' && (
            <UsersView
              users={users}
              currentUserRole={currentUser.role}
              onAddUser={handleAddUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
            />
          )}

          {currentView === 'SETTINGS' && currentUser.role === 'ADMIN' && (
            <SettingsAndMatrixView
              matrixList={matrixList}
              settingsData={settingsData}
              userRole={currentUser.role}
              onSaveMatrix={handleSaveMatrix}
              onSaveSettings={handleSaveSettings}
            />
          )}

          {currentView === 'BACKUP' && currentUser.role === 'ADMIN' && (
            <BackupView
              backupLogs={backupLogs}
              userRole={currentUser.role}
              onCreateBackup={handleCreateBackup}
              onRestoreBackup={handleRestoreBackup}
            />
          )}

          {currentView === 'AUDIT_LOG' && currentUser.role === 'ADMIN' && (
            <AuditLogView logs={auditLogs} />
          )}
        </main>

        <footer className="h-10 bg-slate-100 border-t border-slate-200 px-8 flex items-center justify-between shrink-0 text-[10px] font-mono text-slate-400 uppercase">
          <span>Database Engine: PostgreSQL Supabase</span>
          <div className="flex items-center gap-4 font-bold text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Status: Terhubung ke Supabase
            </span>
          </div>
        </footer>
      </div>

      {/* Modals */}
      <StudentDetailModal
        isOpen={isDetailModalOpen}
        siswa={selectedStudentForDetail}
        violations={violations}
        coachingList={coachingList}
        onClose={() => setIsDetailModalOpen(false)}
      />
    </div>
  );
}
