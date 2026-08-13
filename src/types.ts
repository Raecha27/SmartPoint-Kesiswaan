export type UserRole = 'ADMIN' | 'KESISWAAN';

export type ViewMode =
  | 'DASHBOARD'
  | 'STUDENTS'
  | 'MAJORS'
  | 'CLASSES'
  | 'MASTER_VIOLATIONS'
  | 'VIOLATIONS'
  | 'COACHING'
  | 'REPORTS'
  | 'USERS'
  | 'SETTINGS'
  | 'BACKUP'
  | 'AUDIT_LOG';

export interface User {
  id: string;
  username: string;
  nama: string;
  role: UserRole;
  status: 'AKTIF' | 'NON_AKTIF';
  createdAt: string;
  updatedAt: string;
}

export interface Jurusan {
  id: string;
  kode: string;
  namaJurusan: string;
  status: 'AKTIF' | 'NON_AKTIF';
  createdAt: string;
  updatedAt: string;
}

export interface Kelas {
  id: string;
  namaKelas: string;
  jurusanId: string;
  tingkat: 'X' | 'XI' | 'XII';
  status: 'AKTIF' | 'NON_AKTIF';
  createdAt: string;
  updatedAt: string;
  // Joined fields for convenience
  namaJurusan?: string;
}

export interface Siswa {
  id: string;
  nis: string;
  nisn: string;
  nama: string;
  jenisKelamin: 'L' | 'P';
  jurusanId: string;
  tingkat: 'X' | 'XI' | 'XII';
  kelasId: string;
  status: 'AKTIF' | 'NON_AKTIF';
  createdAt: string;
  updatedAt: string;
  // Computed fields
  totalPoin?: number;
  poinTotal?: number;
  totalPelanggaran?: number;
  statusKedisiplinan?: string;
  namaJurusan?: string;
  namaKelas?: string;
}

export interface MasterPelanggaran {
  id: string;
  kode: string;
  namaPelanggaran: string;
  kategori: 'Ringan' | 'Sedang' | 'Berat';
  poin: number;
  status: 'AKTIF' | 'NON_AKTIF';
  keterangan: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pelanggaran {
  id: string;
  tanggal: string;
  siswaId: string;
  nis: string;
  pelanggaranId: string;
  poin: number;
  keterangan: string;
  petugasId: string;
  createdAt: string;
  updatedAt: string;
  // Joined fields
  namaSiswa?: string;
  namaPelanggaran?: string;
  kategoriPelanggaran?: string;
  namaKelas?: string;
  namaJurusan?: string;
  tingkat?: string;
  namaPetugas?: string;
}

export interface MatriksStatus {
  id: string;
  poinMin: number;
  poinMax: number;
  statusKedisiplinan: string;
  tipeTindakan: string;
  keterangan: string;
  order: number;
}

export interface Pembinaan {
  id: string;
  siswaId: string;
  tanggal: string;
  jenisPembinaan: string;
  catatan: string;
  tindakLanjut: string;
  petugasId: string;
  createdAt: string;
  updatedAt: string;
  // Joined
  namaSiswa?: string;
  nis?: string;
  namaKelas?: string;
  namaJurusan?: string;
  namaPetugas?: string;
}

export interface SettingItem {
  key: string;
  value: string;
  keterangan: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  role: UserRole;
  action: string;
  module: string;
  recordId: string;
  description: string;
  // Joined
  namaUser?: string;
  user?: string;
  details?: string;
}

export interface BackupLog {
  id: string;
  timestamp: string;
  filename: string;
  fileId: string;
  size: string;
  userId: string;
  status: string;
  filePath?: string;
  googleDrivePath: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}
