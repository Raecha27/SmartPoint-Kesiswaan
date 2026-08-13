-- =========================================================================
-- SMART POINT SISWA - SUPABASE DATABASE SCHEMA (PRODUCTION SECURE)
-- Compatible with PostgreSQL on Supabase + Vercel React Vite Frontend
-- =========================================================================

-- Enable UUID Extension and Cryptography
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Drop legacy users table if exists
DROP TABLE IF EXISTS public.users CASCADE;

-- 1. TABEL PROFILES (Tersambung langsung dengan auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username VARCHAR(50) UNIQUE NOT NULL,
    nama VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'KESISWAAN')),
    status VARCHAR(20) NOT NULL DEFAULT 'AKTIF' CHECK (status IN ('AKTIF', 'NONAKTIF')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TABEL JURUSAN (Master Program Keahlian)
CREATE TABLE IF NOT EXISTS public.jurusan (
    id TEXT PRIMARY KEY DEFAULT ('JUR-' || gen_random_uuid()),
    kode VARCHAR(20) UNIQUE NOT NULL,
    nama_jurusan VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'AKTIF' CHECK (status IN ('AKTIF', 'NONAKTIF')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABEL KELAS (Master Rombel / Kelas)
CREATE TABLE IF NOT EXISTS public.kelas (
    id TEXT PRIMARY KEY DEFAULT ('CLS-' || gen_random_uuid()),
    nama_kelas VARCHAR(50) NOT NULL,
    jurusan_id TEXT REFERENCES public.jurusan(id) ON DELETE SET NULL,
    tingkat VARCHAR(10) NOT NULL CHECK (tingkat IN ('X', 'XI', 'XII')),
    status VARCHAR(20) NOT NULL DEFAULT 'AKTIF' CHECK (status IN ('AKTIF', 'NONAKTIF')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABEL SISWA (Data Induk Siswa)
CREATE TABLE IF NOT EXISTS public.siswa (
    id TEXT PRIMARY KEY DEFAULT ('STD-' || gen_random_uuid()),
    nis VARCHAR(30) UNIQUE NOT NULL,
    nisn VARCHAR(30) UNIQUE,
    nama VARCHAR(120) NOT NULL,
    jenis_kelamin VARCHAR(2) NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
    jurusan_id TEXT REFERENCES public.jurusan(id) ON DELETE SET NULL,
    tingkat VARCHAR(10) DEFAULT 'X',
    kelas_id TEXT REFERENCES public.kelas(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'AKTIF' CHECK (status IN ('AKTIF', 'NONAKTIF', 'LULUS', 'MUTASI')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TABEL MASTER_PELANGGARAN (Katalog Jenis Pelanggaran & Bobot Poin)
CREATE TABLE IF NOT EXISTS public.master_pelanggaran (
    id TEXT PRIMARY KEY DEFAULT ('PLG-' || gen_random_uuid()),
    kode VARCHAR(20) UNIQUE NOT NULL,
    nama_pelanggaran VARCHAR(150) NOT NULL,
    kategori VARCHAR(20) NOT NULL CHECK (kategori IN ('Ringan', 'Sedang', 'Berat')),
    poin INT NOT NULL CHECK (poin >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'AKTIF' CHECK (status IN ('AKTIF', 'NONAKTIF')),
    keterangan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABEL PELANGGARAN (Transaksi Catatan Poin Siswa)
CREATE TABLE IF NOT EXISTS public.pelanggaran (
    id TEXT PRIMARY KEY DEFAULT ('TRX-' || extract(epoch from now())::bigint),
    tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
    siswa_id TEXT NOT NULL REFERENCES public.siswa(id) ON DELETE CASCADE,
    nis VARCHAR(30),
    pelanggaran_id TEXT NOT NULL REFERENCES public.master_pelanggaran(id),
    poin INT NOT NULL CHECK (poin >= 0),
    keterangan TEXT,
    petugas_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. TABEL PEMBINAAN (Tindak Lanjut & Konseling)
CREATE TABLE IF NOT EXISTS public.pembinaan (
    id TEXT PRIMARY KEY DEFAULT ('PBN-' || extract(epoch from now())::bigint),
    siswa_id TEXT NOT NULL REFERENCES public.siswa(id) ON DELETE CASCADE,
    tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
    jenis_pembinaan VARCHAR(100) NOT NULL,
    catatan TEXT,
    tindak_lanjut TEXT,
    petugas_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. TABEL MATRIKS_STATUS (Konfigurasi Ambang Batas Poin Sanksi)
CREATE TABLE IF NOT EXISTS public.matriks_status (
    id TEXT PRIMARY KEY DEFAULT ('MTX-' || gen_random_uuid()),
    poin_min INT NOT NULL,
    poin_max INT NOT NULL,
    status_kedisiplinan VARCHAR(100) NOT NULL,
    tipe_tindakan TEXT,
    keterangan TEXT,
    display_order INT DEFAULT 1
);

-- 9. TABEL AUDIT_LOG (Pencatatan Keamanan & Aktivitas)
CREATE TABLE IF NOT EXISTS public.audit_log (
    id TEXT PRIMARY KEY DEFAULT ('LOG-' || extract(epoch from now())::bigint),
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    role VARCHAR(30),
    action VARCHAR(50) NOT NULL,
    module VARCHAR(50) NOT NULL,
    record_id TEXT,
    description TEXT
);

-- 10. TABEL SETTINGS (Konfigurasi Sekolah)
CREATE TABLE IF NOT EXISTS public.settings (
    key VARCHAR(50) PRIMARY KEY,
    value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- 11. TABEL BACKUP_LOGS (Catatan Pencadangan File Fisik Storage)
CREATE TABLE IF NOT EXISTS public.backup_logs (
    id TEXT PRIMARY KEY DEFAULT ('BCK-' || extract(epoch from now())::bigint),
    filename VARCHAR(255) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    file_size VARCHAR(50) NOT NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    status VARCHAR(20) NOT NULL DEFAULT 'BERHASIL' CHECK (status IN ('BERHASIL', 'GAGAL'))
);

-- Inisialisasi Storage Bucket 'backups' di Supabase
INSERT INTO storage.buckets (id, name, public)
VALUES ('backups', 'backups', false)
ON CONFLICT (id) DO NOTHING;

-- =========================================================================
-- SECURITY HELPER & ADMIN RPC FUNCTIONS
-- =========================================================================

-- Helper Function to fetch user's active role from profiles based on auth.uid()
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND status = 'AKTIF';
$$;

-- Trigger Function: Default user role is ALWAYS 'KESISWAAN' for security.
-- Client metadata is NEVER trusted for role assignment.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, nama, role, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'nama', split_part(NEW.email, '@', 1)),
    'KESISWAAN', -- STRICT SECURE DEFAULT
    'AKTIF'
  )
  ON CONFLICT (id) DO UPDATE SET
    nama = EXCLUDED.nama,
    status = EXCLUDED.status;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================================
-- DEPRECATED LEGACY RPC FUNCTIONS (DROPPED & REVOKED)
-- Operasi administratif sensitif Wajib melalui Supabase Edge Functions:
-- 1) admin-create-user
-- 2) admin-update-user
-- 3) admin-delete-user
-- =========================================================================

DROP FUNCTION IF EXISTS public.admin_create_user(TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.admin_update_user(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.admin_delete_user(UUID);

-- =========================================================================
-- INITIAL SEED DATA
-- =========================================================================

DO $$
DECLARE
  admin_uid UUID := 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
  kesiswaan_uid UUID := 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@smartpoint.sch.id') THEN
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud)
    VALUES (
      admin_uid,
      '00000000-0000-0000-0000-000000000000',
      'admin@smartpoint.sch.id',
      crypt('admin123', gen_salt('bf')),
      NOW(),
      '{"provider":"email","providers":["email"]}',
      '{"username":"admin","nama":"Administrator Kesiswaan","role":"ADMIN"}',
      NOW(), NOW(), 'authenticated', 'authenticated'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'kesiswaan@smartpoint.sch.id') THEN
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud)
    VALUES (
      kesiswaan_uid,
      '00000000-0000-0000-0000-000000000000',
      'kesiswaan@smartpoint.sch.id',
      crypt('kesiswaan123', gen_salt('bf')),
      NOW(),
      '{"provider":"email","providers":["email"]}',
      '{"username":"kesiswaan","nama":"Tim Piket Kesiswaan","role":"KESISWAAN"}',
      NOW(), NOW(), 'authenticated', 'authenticated'
    );
  END IF;
END $$;

INSERT INTO public.profiles (id, username, nama, role, status)
VALUES 
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'admin', 'Administrator Kesiswaan', 'ADMIN', 'AKTIF'),
    ('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'kesiswaan', 'Tim Piket Kesiswaan', 'KESISWAAN', 'AKTIF')
ON CONFLICT (id) DO UPDATE SET
    role = EXCLUDED.role,
    status = EXCLUDED.status;

-- Seed Jurusan
INSERT INTO public.jurusan (id, kode, nama_jurusan, status)
VALUES 
    ('JUR-001', 'RPL', 'Rekayasa Perangkat Lunak', 'AKTIF'),
    ('JUR-002', 'TKJ', 'Teknik Komputer & Jaringan', 'AKTIF'),
    ('JUR-003', 'TAV', 'Teknik Audio Video', 'AKTIF'),
    ('JUR-004', 'DPIB', 'Desain Pemodelan & Informasi Bangunan', 'AKTIF')
ON CONFLICT (kode) DO NOTHING;

-- Seed Kelas
INSERT INTO public.kelas (id, nama_kelas, jurusan_id, tingkat, status)
VALUES 
    ('CLS-001', 'X RPL 1', 'JUR-001', 'X', 'AKTIF'),
    ('CLS-002', 'XI TKJ 2', 'JUR-002', 'XI', 'AKTIF'),
    ('CLS-003', 'XII TAV 1', 'JUR-003', 'XII', 'AKTIF')
ON CONFLICT DO NOTHING;

-- Seed Master Pelanggaran
INSERT INTO public.master_pelanggaran (id, kode, nama_pelanggaran, kategori, poin, status, keterangan)
VALUES 
    ('PLG-001', 'P001', 'Terlambat Masuk Sekolah (<15 menit)', 'Ringan', 5, 'AKTIF', 'Terlambat tanpa alasan sah'),
    ('PLG-002', 'P002', 'Terlambat Masuk Sekolah (>30 menit)', 'Ringan', 10, 'AKTIF', 'Terlambat signifikan'),
    ('PLG-003', 'P003', 'Atribut Seragam Tidak Lengkap', 'Ringan', 5, 'AKTIF', 'Tidak memakai dasi/sabuk/kaos kaki'),
    ('PLG-004', 'P004', 'Meninggalkan Kelas Tanpa Izin (Bolos)', 'Sedang', 20, 'AKTIF', 'Cabut saat jam pelajaran'),
    ('PLG-005', 'P005', 'Merokok di Lingkungan Sekolah', 'Sedang', 35, 'AKTIF', 'Tertangkap merokok'),
    ('PLG-006', 'P006', 'Tawuran / Bawa Senjata Tajam / Miras', 'Berat', 75, 'AKTIF', 'Sanksi Kritis Skorsing/Tindakan Dikeluarkan')
ON CONFLICT (kode) DO NOTHING;

-- Seed Matriks Status
INSERT INTO public.matriks_status (id, poin_min, poin_max, status_kedisiplinan, tipe_tindakan, keterangan, display_order)
VALUES
    ('MTX-001', 0, 19, 'Bebas Pelanggaran (Sangat Baik)', 'Pemberian Apresiasi / Observasi', 'Kondisi disiplin aman', 1),
    ('MTX-002', 20, 39, 'Peringatan Lisan (SP 1)', 'Panggilan Wali Kelas & Konseling BK', 'Butuh teguran pertama', 2),
    ('MTX-003', 40, 59, 'Peringatan Tertulis (SP 2)', 'Panggilan Orang Tua & Surat Pernyataan', 'Peringatan keras', 3),
    ('MTX-004', 60, 100, 'Pembinaan Kritis (Skorsing / SP 3)', 'Skorsing & Sidang Kesiswaan', 'Tindakan tegas', 4)
ON CONFLICT DO NOTHING;

-- Seed Settings Default
INSERT INTO public.settings (key, value, description)
VALUES 
    ('namaSekolah', 'SMK Negeri 1 Kedisiplinan', 'Nama instansi sekolah'),
    ('tahunAjaran', '2025/2026', 'Tahun Ajaran Aktif'),
    ('semester', 'Ganjil', 'Semester Berjalan')
ON CONFLICT (key) DO NOTHING;

-- =========================================================================
-- ROW LEVEL SECURITY (RLS) & STRICT AUTHORIZATION POLICIES
-- =========================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.siswa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jurusan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_pelanggaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pelanggaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pembinaan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matriks_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_logs ENABLE ROW LEVEL SECURITY;

-- DROP ALL OLD/WEAK POLICIES
DROP POLICY IF EXISTS "Public Read All" ON public.profiles;
DROP POLICY IF EXISTS "Public Insert All" ON public.profiles;
DROP POLICY IF EXISTS "Public Update All" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete" ON public.profiles;

DROP POLICY IF EXISTS "siswa_select" ON public.siswa;
DROP POLICY IF EXISTS "siswa_all" ON public.siswa;
DROP POLICY IF EXISTS "pelanggaran_select" ON public.pelanggaran;
DROP POLICY IF EXISTS "pelanggaran_all" ON public.pelanggaran;
DROP POLICY IF EXISTS "pembinaan_select" ON public.pembinaan;
DROP POLICY IF EXISTS "pembinaan_all" ON public.pembinaan;

DROP POLICY IF EXISTS "jurusan_select" ON public.jurusan;
DROP POLICY IF EXISTS "jurusan_write" ON public.jurusan;
DROP POLICY IF EXISTS "kelas_select" ON public.kelas;
DROP POLICY IF EXISTS "kelas_write" ON public.kelas;
DROP POLICY IF EXISTS "master_pelanggaran_select" ON public.master_pelanggaran;
DROP POLICY IF EXISTS "master_pelanggaran_write" ON public.master_pelanggaran;
DROP POLICY IF EXISTS "matriks_select" ON public.matriks_status;
DROP POLICY IF EXISTS "matriks_write" ON public.matriks_status;
DROP POLICY IF EXISTS "settings_select" ON public.settings;
DROP POLICY IF EXISTS "settings_write" ON public.settings;

DROP POLICY IF EXISTS "audit_log_select" ON public.audit_log;
DROP POLICY IF EXISTS "audit_log_insert" ON public.audit_log;

DROP POLICY IF EXISTS "backup_logs_select" ON public.backup_logs;
DROP POLICY IF EXISTS "backup_logs_insert" ON public.backup_logs;

-- 1. PROFILES POLICIES
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT USING (
    auth.role() = 'authenticated' AND (
      id = auth.uid() OR public.get_my_role() = 'ADMIN'
    )
  );

CREATE POLICY "profiles_insert" ON public.profiles
  FOR INSERT WITH CHECK (
    auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN'
  );

CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE USING (
    auth.role() = 'authenticated' AND (
      id = auth.uid() OR public.get_my_role() = 'ADMIN'
    )
  );

CREATE POLICY "profiles_delete" ON public.profiles
  FOR DELETE USING (
    auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN'
  );

-- 2. OPERATIONAL TABLES (Siswa, Pelanggaran, Pembinaan)
CREATE POLICY "siswa_select" ON public.siswa
  FOR SELECT USING (auth.role() = 'authenticated' AND public.get_my_role() IN ('ADMIN', 'KESISWAAN'));

CREATE POLICY "siswa_all" ON public.siswa
  FOR ALL USING (auth.role() = 'authenticated' AND public.get_my_role() IN ('ADMIN', 'KESISWAAN'));

CREATE POLICY "pelanggaran_select" ON public.pelanggaran
  FOR SELECT USING (auth.role() = 'authenticated' AND public.get_my_role() IN ('ADMIN', 'KESISWAAN'));

CREATE POLICY "pelanggaran_all" ON public.pelanggaran
  FOR ALL USING (auth.role() = 'authenticated' AND public.get_my_role() IN ('ADMIN', 'KESISWAAN'));

CREATE POLICY "pembinaan_select" ON public.pembinaan
  FOR SELECT USING (auth.role() = 'authenticated' AND public.get_my_role() IN ('ADMIN', 'KESISWAAN'));

CREATE POLICY "pembinaan_all" ON public.pembinaan
  FOR ALL USING (auth.role() = 'authenticated' AND public.get_my_role() IN ('ADMIN', 'KESISWAAN'));

-- 3. MASTER TABLES (Jurusan, Kelas, Master Pelanggaran, Matriks Status, Settings)
CREATE POLICY "jurusan_select" ON public.jurusan
  FOR SELECT USING (auth.role() = 'authenticated' AND public.get_my_role() IN ('ADMIN', 'KESISWAAN'));

CREATE POLICY "jurusan_write" ON public.jurusan
  FOR ALL USING (auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN');

CREATE POLICY "kelas_select" ON public.kelas
  FOR SELECT USING (auth.role() = 'authenticated' AND public.get_my_role() IN ('ADMIN', 'KESISWAAN'));

CREATE POLICY "kelas_write" ON public.kelas
  FOR ALL USING (auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN');

CREATE POLICY "master_pelanggaran_select" ON public.master_pelanggaran
  FOR SELECT USING (auth.role() = 'authenticated' AND public.get_my_role() IN ('ADMIN', 'KESISWAAN'));

CREATE POLICY "master_pelanggaran_write" ON public.master_pelanggaran
  FOR ALL USING (auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN');

CREATE POLICY "matriks_select" ON public.matriks_status
  FOR SELECT USING (auth.role() = 'authenticated' AND public.get_my_role() IN ('ADMIN', 'KESISWAAN'));

CREATE POLICY "matriks_write" ON public.matriks_status
  FOR ALL USING (auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN');

CREATE POLICY "settings_select" ON public.settings
  FOR SELECT USING (auth.role() = 'authenticated' AND public.get_my_role() IN ('ADMIN', 'KESISWAAN'));

CREATE POLICY "settings_write" ON public.settings
  FOR ALL USING (auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN');

-- 4. AUDIT LOG POLICIES
CREATE POLICY "audit_log_select" ON public.audit_log
  FOR SELECT USING (auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN');

CREATE POLICY "audit_log_insert" ON public.audit_log
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 5. BACKUP LOGS POLICIES
CREATE POLICY "backup_logs_select" ON public.backup_logs
  FOR SELECT USING (auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN');

CREATE POLICY "backup_logs_insert" ON public.backup_logs
  FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN');

-- 6. STORAGE POLICIES (Bucket 'backups')
DROP POLICY IF EXISTS "backups_storage_select" ON storage.objects;
DROP POLICY IF EXISTS "backups_storage_insert" ON storage.objects;

CREATE POLICY "backups_storage_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'backups' AND auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN');

CREATE POLICY "backups_storage_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'backups' AND auth.role() = 'authenticated' AND public.get_my_role() = 'ADMIN');
