# SMART POINT SISWA — Aplikasi Monitoring Poin & Kedisiplinan Siswa

Aplikasi Sistem Informasi Monitoring Poin Kedisiplinan Siswa dengan Backend **Supabase (PostgreSQL Database)** dan Frontend **React 19 + Vite + TypeScript** yang di-deploy ke **Vercel**.

---

## 🏛️ ARSITEKTUR SISTEM

```text
                    PENGGUNA / BROWSER
                             │
                             ▼
               ┌───────────────────────────┐
               │          VERCEL           │
               │ React 19 + Vite + TS SPA  │
               │ Edge Global CDN (HTTPS)   │
               └─────────────┬─────────────┘
                             │
                             │ HTTPS REST (PostgREST)
                             ▼
               ┌───────────────────────────┐
               │         SUPABASE          │
               │ PostgreSQL Database       │
               │ Row Level Security (RLS)  │
               │ Authentication & Security │
               └───────────────────────────┘
```

---

## ⚡ FITUR UTAMA

1. **Dashboard Monitoring Real-time**:
   - Total Siswa, Total Pelanggaran, Akumulasi Poin, Status Peringatan & Sesi Pembinaan.
   - Top Pelanggaran Siswa & Riwayat Transaksi Poin Terakhir.
   - Grafik Distribusi Kategori Pelanggaran (Ringan, Sedang, Berat).

2. **Manajemen Siswa (CRUD)**:
   - Pencatatan NIS, NISN, Nama, Jenis Kelamin, Tingkat, Jurusan, dan Kelas.
   - Perhitungan poin kumulatif otomatis dari riwayat transaksi.
   - Status Kedisiplinan otomatis berdasarkan Matriks Aturan Sanksi.

3. **Master Data & Jurusan / Kelas**:
   - Master Jurusan (RPL, TKJ, TAV, DPIB, TSM, dll).
   - Master Kelas terintegrasi dengan Relasi Jurusan ID.
   - Master Jenis Pelanggaran lengkap dengan Bobot Poin & Kategori.

4. **Transaksi Pelanggaran & Poin**:
   - Pencatatan cepat poin pelanggaran siswa.
   - Poin diambil langsung dari Master Data Pelanggaran (mencegah manipulasi frontend).
   - Otomatis mencatat Petugas/Guru Piket dan Timestamp.

5. **Modul Pembinaan & BK**:
   - Pencatatan Tindak Lanjut Pembinaan (Siswa, Tanggal, Jenis Pembinaan, Catatan, Petugas).

6. **Pengaturan Matriks Status Kedisiplinan**:
   - Konfigurasi Rentang Poin Min-Max, Status (Bebas, Peringatan 1, 2, 3, Skorsing, Dikembalikan ke Ortu).

7. **Sistem Keamanan & Hak Akses (Role-Based)**:
   - **ADMIN**: Akses Penuh (Kelola User, Edit Master, Matriks, Audit Log).
   - **TIM KESISWAAN**: Akses Operasional (Input Pelanggaran, Lihat Siswa, Pembinaan, Laporan).

8. **Audit Log & Integritas Relasional**:
   - Semua aktivitas tercatat pada log audit.
   - Menggunakan Foreign Key constraints dan RLS pada PostgreSQL Supabase.

---

## 🚀 PANDUAN DEPLOYMENT

Lihat panduan lengkap deployment di file [`SUPABASE_VERCEL_DEPLOYMENT.md`](./SUPABASE_VERCEL_DEPLOYMENT.md).

### Quick Start (Local Development)

1. **Instalasi Dependencies**:
   ```bash
   npm install
   ```

2. **Jalankan Development Server**:
   ```bash
   npm run dev
   ```
   Buka di browser `http://localhost:3000`.
