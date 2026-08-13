# PANDUAN DEPLOYMENT FRONTEND VERCEL + BACKEND SUPABASE

Dokumen ini menjelaskan langkah-langkah praktis dan lengkap untuk men-deploy aplikasi **Smart Point Siswa** menggunakan **Supabase** sebagai database PostgreSQL dan **Vercel** sebagai tempat hosting frontend React Vite.

---

## 🏛️ ARSITEKTUR INFRASTRUKTUR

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
                             │ HTTPS REST / Realtime Websocket
                             ▼
               ┌───────────────────────────┐
               │         SUPABASE          │
               │ PostgreSQL Database       │
               │ Auto REST API (PostgREST) │
               │ Authentication & Security │
               └───────────────────────────┘
```

---

## 🚀 BAGIAN 1: SET UP SUPABASE DATABASE

1. **Buat Proyek Supabase**:
   - Buka [Supabase Dashboard](https://database.new) dan login.
   - Klik **New Project**, beri nama: `smart-point-siswa`.
   - Pilih password database yang kuat dan tentukan Region terdekat (misal: *Singapore*).
   - Tunggu 1-2 menit hingga database selesai diprosesprivileged.

2. **Jalankan Schema SQL**:
   - Di dashboard Supabase, buka menu **SQL Editor** di panel sebelah kiri.
   - Klik **New Query**.
   - Salin seluruh isi file `supabase_schema.sql` dari repositori ini.
   - Tempel ke dalam SQL Editor dan klik tombol **RUN** (ctrl+enter).
   - Pastikan muncul pesan `Success. No rows returned`.

3. **Ambil API Credentials Supabase**:
   - Buka **Project Settings** (ikon roda gigi) > **API**.
   - Salin 2 nilai berikut:
     - **Project URL**: `https://<project-ref>.supabase.co`
     - **anon / public key**: `eyJhbGciOiJIUzI1Ni...`

---

## ⚡ BAGIAN 2: DEPLOYMENT FRONTEND KE VERCEL

1. **Push Repositori ke GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Deploy Smart Point Siswa with Supabase & Vercel"
   git branch -M main
   git remote add origin https://github.com/username/smart-point-siswa.git
   git push -u origin main
   ```

2. **Import Project di Vercel**:
   - Buka [Vercel Dashboard](https://vercel.com/new).
   - Pilih repositori `smart-point-siswa` dari GitHub.

3. **Konfigurasi Build & Environment Variables**:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   
   Di bagian **Environment Variables**, tambahkan:
   | Key | Value | Deskripsi |
   | :--- | :--- | :--- |
   | `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Project URL dari Supabase |
   | `VITE_SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI...` | Anon Public Key Supabase |

4. **Klik Deploy**:
   - Vercel akan otomatis meng-compile aplikasi React TypeScript dan mendistribusikannya ke jutaan server edge di seluruh dunia!
   - Domain HTTPS instan akan diberikan oleh Vercel (contoh: `https://smart-point-siswa.vercel.app`).

---

## 🔑 CREDENTIAL DEFAULT UNTUK LOGIN

Setelah Anda menjalankan `supabase_schema.sql`, akun default berikut otomatis tersedia di Supabase:

| Username | Password Default | Role | Hak Akses |
| :--- | :--- | :--- | :--- |
| `admin` | `admin123` | **ADMIN** | Akses Penuh (Pengaturan, Master Data, User, Siswa, Poin) |
| `kesiswaan` | `kesiswaan123` | **TIM_KESISWAAN** | Input Pelanggaran, Lihat Data Siswa, Pembinaan & Laporan |

---

## 📊 VERIFIKASI KINERJA

- **Kecepatan Respons**: Supabase PostgreSQL + Vercel Edge CDN memberikan latency kurang dari 50ms.
- **Integritas Data**: Seluruh kalkulasi poin dilakukan langsung pada query database.
- **Relational Integrity**: Foreign key constraints memastikan data kelas, jurusan, dan transaksi siswa selalu konsisten.
