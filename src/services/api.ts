/// <reference types="vite/client" />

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
  ApiResponse
} from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

// Helper to record Audit Log entries directly in Supabase using the current authenticated user session
async function logAudit(
  action: string,
  module: string,
  recordId: string,
  description: string
) {
  if (!supabase) return;
  try {
    const { data: authData } = await supabase.auth.getUser();
    const uid = authData.user?.id;
    if (!uid) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', uid)
      .maybeSingle();

    await supabase.from('audit_log').insert([
      {
        user_id: uid,
        role: profile?.role || 'AUTHENTICATED',
        action,
        module,
        record_id: recordId || '',
        description
      }
    ]);
  } catch (e) {
    console.error('Audit log write error:', e);
  }
}

export async function apiRequest<T = any>(
  action: string,
  method: string,
  payload: any = {}
): Promise<ApiResponse<T>> {
  if (!isSupabaseConfigured() || !supabase) {
    return {
      success: false,
      message: 'Database Supabase tidak terhubung. Pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY diatur dengan benar.'
    };
  }

  try {
    // ---------------------------------------------------------------------
    // AUTHENTICATION (SUPABASE AUTH OFFICIAL)
    // ---------------------------------------------------------------------
    if (action === 'auth') {
      if (method === 'login') {
        const usernameOrEmail = (payload.username || payload.email || '').trim();
        const password = (payload.password || '').trim();

        if (!usernameOrEmail || !password) {
          return { success: false, message: 'Username / Email dan password wajib diisi' };
        }

        // Determine email address format
        let email = usernameOrEmail;
        if (!email.includes('@')) {
          email = `${email.toLowerCase()}@smartpoint.sch.id`;
        }

        // Call Supabase Auth Official API
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (authError || !authData.session) {
          return {
            success: false,
            message: 'Login gagal. Periksa username/email dan password Anda.'
          };
        }

        const uid = authData.session.user.id;

        // Fetch user profile from profiles table
        const { data: profile, error: profError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', uid)
          .maybeSingle();

        if (profError || !profile) {
          await supabase.auth.signOut();
          return { success: false, message: 'Profil pengguna tidak ditemukan pada sistem.' };
        }

        if (profile.status === 'NONAKTIF' || profile.status === 'NON_AKTIF') {
          await supabase.auth.signOut();
          return { success: false, message: 'Akun Anda telah dinonaktifkan. Hubungi administrator.' };
        }

        const userObj: User = {
          id: profile.id,
          username: profile.username,
          nama: profile.nama,
          role: profile.role as any,
          status: profile.status === 'AKTIF' ? 'AKTIF' : 'NON_AKTIF',
          createdAt: profile.created_at || new Date().toISOString(),
          updatedAt: profile.updated_at || new Date().toISOString()
        };

        await logAudit('LOGIN', 'AUTH', profile.id, `User ${profile.username} berhasil login`);

        return {
          success: true,
          message: 'Login berhasil',
          data: { user: userObj } as any
        };
      }

      if (method === 'logout') {
        const { data: authData } = await supabase.auth.getUser();
        if (authData.user) {
          await logAudit('LOGOUT', 'AUTH', authData.user.id, 'User logout dari aplikasi');
        }
        await supabase.auth.signOut();
        return { success: true, message: 'Logout berhasil' };
      }

      if (method === 'getCurrentUser') {
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) {
          return { success: false, message: 'Tidak ada sesi aktif' };
        }

        const uid = sessionData.session.user.id;
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', uid)
          .maybeSingle();

        if (!profile || profile.status === 'NONAKTIF' || profile.status === 'NON_AKTIF') {
          await supabase.auth.signOut();
          return { success: false, message: 'Akun Anda telah dinonaktifkan. Hubungi administrator.' };
        }

        const userObj: User = {
          id: profile.id,
          username: profile.username,
          nama: profile.nama,
          role: profile.role as any,
          status: profile.status === 'AKTIF' ? 'AKTIF' : 'NON_AKTIF',
          createdAt: profile.created_at || new Date().toISOString(),
          updatedAt: profile.updated_at || new Date().toISOString()
        };

        return { success: true, message: 'Sesi aktif', data: userObj as any };
      }
    }

    // ---------------------------------------------------------------------
    // STUDENTS (SISWA)
    // ---------------------------------------------------------------------
    if (action === 'students') {
      if (method === 'list') {
        const { data: stData, error } = await supabase
          .from('siswa')
          .select('*, jurusan(nama_jurusan), kelas(nama_kelas)')
          .order('nama', { ascending: true });

        if (error) throw error;

        // Fetch all violations to aggregate points dynamically
        const { data: vData } = await supabase.from('pelanggaran').select('siswa_id, poin');
        const pointMap: Record<string, number> = {};
        const countMap: Record<string, number> = {};

        (vData || []).forEach(v => {
          pointMap[v.siswa_id] = (pointMap[v.siswa_id] || 0) + (Number(v.poin) || 0);
          countMap[v.siswa_id] = (countMap[v.siswa_id] || 0) + 1;
        });

        const formatted: Siswa[] = (stData || []).map(s => {
          const pts = pointMap[s.id] || 0;
          let statusK = 'Bebas Pelanggaran (Sangat Baik)';
          if (pts >= 60) statusK = 'Pembinaan Kritis (Skorsing / SP 3)';
          else if (pts >= 40) statusK = 'Peringatan Tertulis (SP 2)';
          else if (pts >= 20) statusK = 'Peringatan Lisan (SP 1)';

          return {
            id: s.id,
            nis: s.nis,
            nisn: s.nisn || '',
            nama: s.nama,
            jenisKelamin: s.jenis_kelamin,
            jurusanId: s.jurusan_id || '',
            namaJurusan: s.jurusan?.nama_jurusan || 'Umum',
            tingkat: s.tingkat || 'X',
            kelasId: s.kelas_id || '',
            namaKelas: s.kelas?.nama_kelas || 'Umum',
            status: s.status === 'AKTIF' ? 'AKTIF' : 'NON_AKTIF',
            totalPoin: pts,
            poinTotal: pts,
            totalPelanggaran: countMap[s.id] || 0,
            statusKedisiplinan: statusK,
            createdAt: s.created_at || new Date().toISOString(),
            updatedAt: s.updated_at || new Date().toISOString()
          };
        });

        return { success: true, message: 'Data siswa berhasil dimuat', data: formatted as any };
      }

      if (method === 'create') {
        const { data: existing } = await supabase
          .from('siswa')
          .select('id')
          .eq('nis', payload.nis)
          .maybeSingle();

        if (existing) {
          return { success: false, message: `NIS ${payload.nis} sudah terdaftar dalam sistem.` };
        }

        const { data, error } = await supabase
          .from('siswa')
          .insert([
            {
              nis: payload.nis,
              nisn: payload.nisn || null,
              nama: payload.nama,
              jenis_kelamin: payload.jenisKelamin || 'L',
              jurusan_id: payload.jurusanId || null,
              tingkat: payload.tingkat || 'X',
              kelas_id: payload.kelasId || null,
              status: 'AKTIF'
            }
          ])
          .select()
          .single();

        if (error) throw error;

        await logAudit('CREATE', 'SISWA', data.id, `Menambahkan siswa baru: ${payload.nama}`);

        return { success: true, message: 'Siswa berhasil ditambahkan', data: data as any };
      }

      if (method === 'update') {
        const { data, error } = await supabase
          .from('siswa')
          .update({
            nis: payload.nis,
            nisn: payload.nisn,
            nama: payload.nama,
            jenis_kelamin: payload.jenisKelamin,
            jurusan_id: payload.jurusanId || null,
            tingkat: payload.tingkat,
            kelas_id: payload.kelasId || null,
            status: payload.status,
            updated_at: new Date().toISOString()
          })
          .eq('id', payload.id)
          .select()
          .single();

        if (error) throw error;

        await logAudit('UPDATE', 'SISWA', payload.id, `Memperbarui data siswa: ${payload.nama}`);

        return { success: true, message: 'Data siswa berhasil diperbarui', data: data as any };
      }

      if (method === 'delete') {
        const { error } = await supabase.from('siswa').delete().eq('id', payload.id);
        if (error) throw error;

        await logAudit('DELETE', 'SISWA', payload.id, `Menghapus data siswa ID: ${payload.id}`);

        return { success: true, message: 'Siswa berhasil dihapus dari Supabase' };
      }
    }

    // ---------------------------------------------------------------------
    // MAJORS (JURUSAN)
    // ---------------------------------------------------------------------
    if (action === 'majors') {
      if (method === 'list') {
        const { data, error } = await supabase.from('jurusan').select('*').order('kode', { ascending: true });
        if (error) throw error;

        const formatted: Jurusan[] = (data || []).map(j => ({
          id: j.id,
          kode: j.kode,
          namaJurusan: j.nama_jurusan,
          status: j.status === 'AKTIF' ? 'AKTIF' : 'NON_AKTIF',
          createdAt: j.created_at || new Date().toISOString(),
          updatedAt: j.updated_at || new Date().toISOString()
        }));

        return { success: true, message: 'Data jurusan dimuat', data: formatted as any };
      }

      if (method === 'create') {
        const { data, error } = await supabase
          .from('jurusan')
          .insert([{ kode: payload.kode, nama_jurusan: payload.namaJurusan, status: 'AKTIF' }])
          .select()
          .single();

        if (error) throw error;

        await logAudit('CREATE', 'JURUSAN', data.id, `Menambahkan jurusan: ${payload.namaJurusan}`);

        return { success: true, message: 'Jurusan berhasil ditambahkan', data: data as any };
      }

      if (method === 'update') {
        const { data, error } = await supabase
          .from('jurusan')
          .update({
            kode: payload.kode,
            nama_jurusan: payload.namaJurusan,
            status: payload.status,
            updated_at: new Date().toISOString()
          })
          .eq('id', payload.id)
          .select()
          .single();

        if (error) throw error;

        await logAudit('UPDATE', 'JURUSAN', payload.id, `Memperbarui jurusan: ${payload.namaJurusan}`);

        return { success: true, message: 'Jurusan berhasil diperbarui', data: data as any };
      }

      if (method === 'delete') {
        const { data: linkedClasses } = await supabase.from('kelas').select('id').eq('jurusan_id', payload.id).limit(1);
        if (linkedClasses && linkedClasses.length > 0) {
          return { success: false, message: 'Jurusan tidak dapat dihapus karena masih digunakan oleh data kelas.' };
        }

        const { error } = await supabase.from('jurusan').delete().eq('id', payload.id);
        if (error) throw error;

        await logAudit('DELETE', 'JURUSAN', payload.id, `Menghapus jurusan ID: ${payload.id}`);

        return { success: true, message: 'Jurusan berhasil dihapus' };
      }
    }

    // ---------------------------------------------------------------------
    // CLASSES (KELAS)
    // ---------------------------------------------------------------------
    if (action === 'classes') {
      if (method === 'list') {
        const { data, error } = await supabase
          .from('kelas')
          .select('*, jurusan(nama_jurusan)')
          .order('nama_kelas', { ascending: true });

        if (error) throw error;

        const formatted: Kelas[] = (data || []).map(c => ({
          id: c.id,
          namaKelas: c.nama_kelas,
          jurusanId: c.jurusan_id || '',
          namaJurusan: c.jurusan?.nama_jurusan || 'Umum',
          tingkat: c.tingkat || 'X',
          status: c.status === 'AKTIF' ? 'AKTIF' : 'NON_AKTIF',
          createdAt: c.created_at || new Date().toISOString(),
          updatedAt: c.updated_at || new Date().toISOString()
        }));

        return { success: true, message: 'Data kelas dimuat', data: formatted as any };
      }

      if (method === 'create') {
        const { data, error } = await supabase
          .from('kelas')
          .insert([
            {
              nama_kelas: payload.namaKelas,
              jurusan_id: payload.jurusanId || null,
              tingkat: payload.tingkat || 'X',
              status: 'AKTIF'
            }
          ])
          .select()
          .single();

        if (error) throw error;

        await logAudit('CREATE', 'KELAS', data.id, `Menambahkan kelas: ${payload.namaKelas}`);

        return { success: true, message: 'Kelas berhasil dibuat', data: data as any };
      }

      if (method === 'update') {
        const { data, error } = await supabase
          .from('kelas')
          .update({
            nama_kelas: payload.namaKelas,
            jurusan_id: payload.jurusanId || null,
            tingkat: payload.tingkat,
            status: payload.status,
            updated_at: new Date().toISOString()
          })
          .eq('id', payload.id)
          .select()
          .single();

        if (error) throw error;

        await logAudit('UPDATE', 'KELAS', payload.id, `Memperbarui kelas: ${payload.namaKelas}`);

        return { success: true, message: 'Kelas berhasil diperbarui', data: data as any };
      }

      if (method === 'delete') {
        const { data: linkedStudents } = await supabase.from('siswa').select('id').eq('kelas_id', payload.id).limit(1);
        if (linkedStudents && linkedStudents.length > 0) {
          return { success: false, message: 'Kelas tidak dapat dihapus karena masih memiliki siswa terdaftar.' };
        }

        const { error } = await supabase.from('kelas').delete().eq('id', payload.id);
        if (error) throw error;

        await logAudit('DELETE', 'KELAS', payload.id, `Menghapus kelas ID: ${payload.id}`);

        return { success: true, message: 'Kelas berhasil dihapus' };
      }
    }

    // ---------------------------------------------------------------------
    // MASTER VIOLATIONS (KATALOG PELANGGARAN)
    // ---------------------------------------------------------------------
    if (action === 'masterViolations') {
      if (method === 'list') {
        const { data, error } = await supabase.from('master_pelanggaran').select('*').order('kode', { ascending: true });
        if (error) throw error;

        const formatted: MasterPelanggaran[] = (data || []).map(m => ({
          id: m.id,
          kode: m.kode,
          namaPelanggaran: m.nama_pelanggaran,
          kategori: m.kategori,
          poin: Number(m.poin) || 0,
          status: m.status === 'AKTIF' ? 'AKTIF' : 'NON_AKTIF',
          keterangan: m.keterangan || '',
          createdAt: m.created_at || new Date().toISOString(),
          updatedAt: m.updated_at || new Date().toISOString()
        }));

        return { success: true, message: 'Katalog pelanggaran dimuat', data: formatted as any };
      }

      if (method === 'create') {
        const { data, error } = await supabase
          .from('master_pelanggaran')
          .insert([
            {
              kode: payload.kode,
              nama_pelanggaran: payload.namaPelanggaran,
              kategori: payload.kategori || 'Ringan',
              poin: Number(payload.poin) || 5,
              status: 'AKTIF',
              keterangan: payload.keterangan || ''
            }
          ])
          .select()
          .single();

        if (error) throw error;

        await logAudit('CREATE', 'MASTER_PELANGGARAN', data.id, `Menambahkan master pelanggaran: ${payload.namaPelanggaran}`);

        return { success: true, message: 'Master pelanggaran berhasil dibuat', data: data as any };
      }

      if (method === 'update') {
        const { data, error } = await supabase
          .from('master_pelanggaran')
          .update({
            kode: payload.kode,
            nama_pelanggaran: payload.namaPelanggaran,
            kategori: payload.kategori,
            poin: Number(payload.poin),
            status: payload.status,
            keterangan: payload.keterangan,
            updated_at: new Date().toISOString()
          })
          .eq('id', payload.id)
          .select()
          .single();

        if (error) throw error;

        await logAudit('UPDATE', 'MASTER_PELANGGARAN', payload.id, `Memperbarui master pelanggaran: ${payload.namaPelanggaran}`);

        return { success: true, message: 'Master pelanggaran berhasil diperbarui', data: data as any };
      }

      if (method === 'delete') {
        const { error } = await supabase.from('master_pelanggaran').delete().eq('id', payload.id);
        if (error) throw error;

        await logAudit('DELETE', 'MASTER_PELANGGARAN', payload.id, `Menghapus master pelanggaran ID: ${payload.id}`);

        return { success: true, message: 'Master pelanggaran dihapus' };
      }
    }

    // ---------------------------------------------------------------------
    // TRANSACTIONS / VIOLATIONS (PENCATATAN PELANGGARAN)
    // ---------------------------------------------------------------------
    if (action === 'violations') {
      if (method === 'list') {
        const { data, error } = await supabase
          .from('pelanggaran')
          .select('*, siswa(nama, nis, kelas(nama_kelas), jurusan(nama_jurusan)), master_pelanggaran(nama_pelanggaran, kategori, poin), profiles(nama)')
          .order('created_at', { ascending: false });

        if (error) throw error;

        const formatted: Pelanggaran[] = (data || []).map(v => ({
          id: v.id,
          tanggal: v.tanggal,
          siswaId: v.siswa_id,
          nis: v.nis || v.siswa?.nis || '',
          pelanggaranId: v.pelanggaran_id,
          poin: Number(v.poin) || Number(v.master_pelanggaran?.poin) || 0,
          keterangan: v.keterangan || '',
          petugasId: v.petugas_id || '',
          namaSiswa: v.siswa?.nama || 'Siswa',
          namaPelanggaran: v.master_pelanggaran?.nama_pelanggaran || 'Pelanggaran',
          kategoriPelanggaran: v.master_pelanggaran?.kategori || 'Ringan',
          namaKelas: v.siswa?.kelas?.nama_kelas || 'Umum',
          namaJurusan: v.siswa?.jurusan?.nama_jurusan || 'Umum',
          namaPetugas: v.profiles?.nama || 'Petugas Kesiswaan',
          createdAt: v.created_at || new Date().toISOString(),
          updatedAt: v.updated_at || new Date().toISOString()
        }));

        return { success: true, message: 'Daftar pelanggaran dimuat', data: formatted as any };
      }

      if (method === 'create') {
        const { data: mv } = await supabase
          .from('master_pelanggaran')
          .select('poin')
          .eq('id', payload.pelanggaranId)
          .single();

        const poin = Number(mv?.poin) || Number(payload.poin) || 5;

        const { data: st } = await supabase
          .from('siswa')
          .select('nis, nama')
          .eq('id', payload.siswaId)
          .single();

        const { data: authData } = await supabase.auth.getUser();
        const petugasId = authData.user?.id || null;

        const { data, error } = await supabase
          .from('pelanggaran')
          .insert([
            {
              tanggal: payload.tanggal || new Date().toISOString().split('T')[0],
              siswa_id: payload.siswaId,
              nis: st?.nis || payload.nis || '',
              pelanggaran_id: payload.pelanggaranId,
              poin,
              keterangan: payload.keterangan || '',
              petugas_id: petugasId
            }
          ])
          .select()
          .single();

        if (error) throw error;

        await logAudit(
          'CREATE',
          'PELANGGARAN',
          data.id,
          `Pencatatan pelanggaran siswa ${st?.nama || payload.siswaId} (${poin} Poin)`
        );

        return { success: true, message: 'Pencatatan pelanggaran berhasil disimpan di Supabase', data: data as any };
      }

      if (method === 'delete') {
        const { error } = await supabase.from('pelanggaran').delete().eq('id', payload.id);
        if (error) throw error;

        await logAudit('DELETE', 'PELANGGARAN', payload.id, `Menghapus transaksi pelanggaran ID: ${payload.id}`);

        return { success: true, message: 'Transaksi pelanggaran berhasil dihapus dari Supabase' };
      }
    }

    // ---------------------------------------------------------------------
    // COACHING (PEMBINAAN)
    // ---------------------------------------------------------------------
    if (action === 'coaching') {
      if (method === 'list') {
        const { data, error } = await supabase
          .from('pembinaan')
          .select('*, siswa(nama, nis, kelas(nama_kelas), jurusan(nama_jurusan)), profiles(nama)')
          .order('created_at', { ascending: false });

        if (error) throw error;

        const formatted: Pembinaan[] = (data || []).map(p => ({
          id: p.id,
          siswaId: p.siswa_id,
          tanggal: p.tanggal,
          jenisPembinaan: p.jenis_pembinaan,
          catatan: p.catatan || '',
          tindakLanjut: p.tindak_lanjut || '',
          petugasId: p.petugas_id || '',
          namaSiswa: p.siswa?.nama || 'Siswa',
          nis: p.siswa?.nis || '',
          namaKelas: p.siswa?.kelas?.nama_kelas || 'Umum',
          namaJurusan: p.siswa?.jurusan?.nama_jurusan || 'Umum',
          namaPetugas: p.profiles?.nama || 'Petugas Kesiswaan',
          createdAt: p.created_at || new Date().toISOString(),
          updatedAt: p.updated_at || new Date().toISOString()
        }));

        return { success: true, message: 'Data pembinaan dimuat', data: formatted as any };
      }

      if (method === 'create') {
        const { data: authData } = await supabase.auth.getUser();
        const petugasId = authData.user?.id || null;

        const { data, error } = await supabase
          .from('pembinaan')
          .insert([
            {
              siswa_id: payload.siswaId,
              tanggal: payload.tanggal || new Date().toISOString().split('T')[0],
              jenis_pembinaan: payload.jenisPembinaan,
              catatan: payload.catatan || '',
              tindak_lanjut: payload.tindakLanjut || '',
              petugas_id: petugasId
            }
          ])
          .select()
          .single();

        if (error) throw error;

        await logAudit('CREATE', 'PEMBINAAN', data.id, `Sesi pembinaan dicatat untuk siswa ID: ${payload.siswaId}`);

        return { success: true, message: 'Sesi pembinaan berhasil dicatat ke Supabase', data: data as any };
      }
    }

    // ---------------------------------------------------------------------
    // MATRIX STATUS KEDISIPLINAN
    // ---------------------------------------------------------------------
    if (action === 'matrix') {
      if (method === 'list') {
        const { data, error } = await supabase.from('matriks_status').select('*').order('display_order', { ascending: true });
        if (error) throw error;

        const formatted: MatriksStatus[] = (data || []).map(m => ({
          id: m.id,
          poinMin: Number(m.poin_min),
          poinMax: Number(m.poin_max),
          statusKedisiplinan: m.status_kedisiplinan,
          tipeTindakan: m.tipe_tindakan || '',
          keterangan: m.keterangan || '',
          order: Number(m.display_order) || 1
        }));

        return { success: true, message: 'Matriks status dimuat', data: formatted as any };
      }

      if (method === 'update') {
        const items: MatriksStatus[] = payload.items || [];
        for (const item of items) {
          await supabase.from('matriks_status').upsert({
            id: item.id,
            poin_min: item.poinMin,
            poin_max: item.poinMax,
            status_kedisiplinan: item.statusKedisiplinan,
            tipe_tindakan: item.tipeTindakan,
            keterangan: item.keterangan,
            display_order: item.order
          });
        }

        await logAudit('UPDATE', 'SETTINGS', 'MATRIX', 'Memperbarui matriks status kedisiplinan');

        return { success: true, message: 'Matriks Status Kedisiplinan diperbarui di Supabase!' };
      }
    }

    // ---------------------------------------------------------------------
    // ---------------------------------------------------------------------
    // USER MANAGEMENT (STRICT SUPABASE EDGE FUNCTIONS ONLY)
    // ---------------------------------------------------------------------
    if (action === 'users') {
      if (method === 'list') {
        const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
        if (error) throw error;

        const formatted: User[] = (data || []).map(u => ({
          id: u.id,
          username: u.username,
          nama: u.nama,
          role: u.role as any,
          status: u.status === 'AKTIF' ? 'AKTIF' : 'NON_AKTIF',
          createdAt: u.created_at || new Date().toISOString(),
          updatedAt: u.updated_at || new Date().toISOString()
        }));

        return { success: true, message: 'Daftar user dimuat', data: formatted as any };
      }

      if (method === 'create') {
        const username = (payload.username || '').trim();
        const password = payload.password || '123456';
        const nama = (payload.nama || '').trim();
        const role = payload.role === 'ADMIN' ? 'ADMIN' : 'KESISWAAN';

        if (!username || !nama) {
          return { success: false, message: 'Username dan nama wajib diisi.' };
        }

        // STRICT SINGLE PATH: Invoke Edge Function admin-create-user ONLY
        const { data, error } = await supabase.functions.invoke('admin-create-user', {
          body: { username, nama, password, role }
        });

        if (error) {
          return { success: false, message: error.message || 'Gagal memanggil Edge Function admin-create-user.' };
        }

        if (!data || !data.success) {
          return { success: false, message: data?.message || 'Gagal membuat user baru.' };
        }

        return { success: true, message: data.message || `User ${username} berhasil dibuat.`, data: data.data };
      }

      if (method === 'update') {
        const userId = payload.id;
        const username = payload.username;
        const nama = payload.nama;
        const role = payload.role;
        const status = payload.status === 'AKTIF' ? 'AKTIF' : 'NONAKTIF';
        const password = payload.password;

        if (!userId) {
          return { success: false, message: 'User ID wajib dispesifikasikan.' };
        }

        // STRICT SINGLE PATH: Invoke Edge Function admin-update-user ONLY
        const { data, error } = await supabase.functions.invoke('admin-update-user', {
          body: { userId, username, nama, role, status, password }
        });

        if (error) {
          return { success: false, message: error.message || 'Gagal memanggil Edge Function admin-update-user.' };
        }

        if (!data || !data.success) {
          return { success: false, message: data?.message || 'Gagal memperbarui user.' };
        }

        return { success: true, message: data.message || 'Profil user berhasil diperbarui.' };
      }

      if (method === 'delete') {
        const userId = payload.id;

        if (!userId) {
          return { success: false, message: 'User ID wajib dispesifikasikan.' };
        }

        // STRICT SINGLE PATH: Invoke Edge Function admin-delete-user ONLY
        const { data, error } = await supabase.functions.invoke('admin-delete-user', {
          body: { userId }
        });

        if (error) {
          return { success: false, message: error.message || 'Gagal memanggil Edge Function admin-delete-user.' };
        }

        if (!data || !data.success) {
          return { success: false, message: data?.message || 'Gagal menghapus user.' };
        }

        return { success: true, message: data.message || 'User berhasil dihapus.' };
      }
    }

    // ---------------------------------------------------------------------
    // DASHBOARD SUMMARY
    // ---------------------------------------------------------------------
    if (action === 'dashboard' && method === 'summary') {
      const [stRes, viRes] = await Promise.all([
        supabase.from('siswa').select('id').eq('status', 'AKTIF'),
        supabase.from('pelanggaran').select('siswa_id, poin, master_pelanggaran(kategori)')
      ]);

      const students = stRes.data || [];
      const violations = viRes.data || [];

      let totalPoints = 0;
      const pointMap: Record<string, number> = {};
      violations.forEach(v => {
        const pts = Number(v.poin) || 0;
        pointMap[v.siswa_id] = (pointMap[v.siswa_id] || 0) + pts;
        totalPoints += pts;
      });

      let warningCount = 0;
      let coachingCount = 0;
      students.forEach(s => {
        const pts = pointMap[s.id] || 0;
        if (pts >= 20 && pts < 60) warningCount++;
        if (pts >= 60) coachingCount++;
      });

      const categoryStats = [
        { name: 'Ringan', count: violations.filter(v => (v.master_pelanggaran as any)?.kategori === 'Ringan').length },
        { name: 'Sedang', count: violations.filter(v => (v.master_pelanggaran as any)?.kategori === 'Sedang').length },
        { name: 'Berat', count: violations.filter(v => (v.master_pelanggaran as any)?.kategori === 'Berat').length }
      ];

      return {
        success: true,
        message: 'Ringkasan dashboard dimuat',
        data: {
          totalStudents: students.length,
          totalViolations: violations.length,
          totalPoints,
          warningCount,
          coachingCount,
          categoryStats
        } as any
      };
    }

    // ---------------------------------------------------------------------
    // SETTINGS
    // ---------------------------------------------------------------------
    if (action === 'settings') {
      if (method === 'get') {
        const { data, error } = await supabase.from('settings').select('*');
        if (error) throw error;

        const resObj: Record<string, string> = {};
        (data || []).forEach(s => {
          resObj[s.key] = s.value;
        });

        return { success: true, message: 'Pengaturan dimuat', data: resObj as any };
      }

      if (method === 'save') {
        const updates = Object.entries(payload.settings || {}).map(([key, value]) => ({
          key,
          value: String(value),
          updated_at: new Date().toISOString()
        }));

        const { error } = await supabase.from('settings').upsert(updates);
        if (error) throw error;

        await logAudit('UPDATE', 'SETTINGS', 'GENERAL', 'Memperbarui konfigurasi sekolah');

        return { success: true, message: 'Pengaturan sekolah berhasil disimpan' };
      }
    }

    // ---------------------------------------------------------------------
    // AUDIT LOGS & BACKUP MANAGEMENT (STRICT SUPABASE EDGE FUNCTIONS ONLY)
    // ---------------------------------------------------------------------
    if (action === 'auditLogs' && method === 'list') {
      const { data, error } = await supabase
        .from('audit_log')
        .select('*, profiles(nama, username)')
        .order('timestamp', { ascending: false });

      if (error) throw error;

      const formatted: AuditLog[] = (data || []).map(l => ({
        id: l.id,
        timestamp: l.timestamp,
        userId: l.user_id || 'SYSTEM',
        role: (l.role || 'ADMIN') as any,
        action: l.action,
        module: l.module,
        recordId: l.record_id || '',
        description: l.description || '',
        namaUser: l.profiles?.nama || l.profiles?.username || 'Sistem'
      }));

      return { success: true, message: 'Audit log dimuat', data: formatted as any };
    }

    if (action === 'backup') {
      if (method === 'list') {
        const { data } = await supabase
          .from('backup_logs')
          .select('*')
          .order('created_at', { ascending: false });

        const formatted: BackupLog[] = (data || []).map(b => ({
          id: b.id,
          timestamp: b.created_at,
          filename: b.filename,
          fileId: b.id,
          size: b.file_size,
          userId: b.created_by || 'ADMIN',
          status: b.status,
          filePath: b.file_path,
          googleDrivePath: b.file_path || `backups/${b.filename}`
        }));

        return { success: true, message: 'Data backup dimuat', data: formatted as any };
      }

      if (method === 'create') {
        // STRICT SINGLE PATH: Invoke Edge Function create-backup ONLY
        const { data, error } = await supabase.functions.invoke('create-backup');

        if (error) {
          return { success: false, message: error.message || 'Gagal memanggil Edge Function create-backup.' };
        }

        if (!data || !data.success) {
          return { success: false, message: data?.message || 'Gagal membuat backup database.' };
        }

        return {
          success: true,
          message: data.message || 'Backup database berhasil dibuat dan tersimpan aman!',
          data: data.data as any
        };
      }

      if (method === 'download') {
        const filePath = payload.filePath || `backups/${payload.filename}`;
        const { data, error } = await supabase.storage.from('backups').download(filePath);

        if (error || !data) {
          return { success: false, message: 'File backup tidak dapat diunduh dari Supabase Storage.' };
        }

        return { success: true, message: 'File siap didownload', data: data as any };
      }

      if (method === 'restore') {
        const backupData = payload.backupData;
        const filePath = payload.filePath;

        // STRICT SINGLE PATH: Invoke Edge Function restore-backup ONLY
        const { data, error } = await supabase.functions.invoke('restore-backup', {
          body: { backupData, filePath }
        });

        if (error) {
          return { success: false, message: error.message || 'Gagal memanggil Edge Function restore-backup.' };
        }

        if (!data || !data.success) {
          return { success: false, message: data?.message || 'Gagal melakukan restore database.' };
        }

        return { success: true, message: data.message || 'Restore database dari file backup berhasil diproses!' };
      }
    }

    return { success: false, message: 'Aksi tidak dikenali' };
  } catch (err: any) {
    console.error('Supabase API Error:', err);
    return {
      success: false,
      message: err.message || 'Terjadi kesalahan sistem pada database Supabase',
      error: String(err)
    };
  }
}

// Service Export Wrappers
export const authService = {
  login: (username: string, password?: string) =>
    apiRequest<{ user: User }>('auth', 'login', { username, password }),
  logout: () => apiRequest<void>('auth', 'logout'),
  getCurrentUser: () => apiRequest<User>('auth', 'getCurrentUser')
};

export const studentService = {
  getStudents: () => apiRequest<Siswa[]>('students', 'list'),
  getStudentById: (id: string) => apiRequest<Siswa>('students', 'get', { id }),
  createStudent: (data: Partial<Siswa>) =>
    apiRequest<Siswa>('students', 'create', data),
  updateStudent: (id: string, data: Partial<Siswa>) =>
    apiRequest<Siswa>('students', 'update', { id, ...data }),
  deleteStudent: (id: string) =>
    apiRequest<void>('students', 'delete', { id })
};

export const majorService = {
  getMajors: () => apiRequest<Jurusan[]>('majors', 'list'),
  createMajor: (data: Partial<Jurusan>) =>
    apiRequest<Jurusan>('majors', 'create', data),
  updateMajor: (id: string, data: Partial<Jurusan>) =>
    apiRequest<Jurusan>('majors', 'update', { id, ...data }),
  deleteMajor: (id: string) =>
    apiRequest<void>('majors', 'delete', { id })
};

export const classService = {
  getClasses: () => apiRequest<Kelas[]>('classes', 'list'),
  createClass: (data: Partial<Kelas>) =>
    apiRequest<Kelas>('classes', 'create', data),
  updateClass: (id: string, data: Partial<Kelas>) =>
    apiRequest<Kelas>('classes', 'update', { id, ...data }),
  deleteClass: (id: string) =>
    apiRequest<void>('classes', 'delete', { id })
};

export const violationService = {
  getMasterViolations: () => apiRequest<MasterPelanggaran[]>('masterViolations', 'list'),
  createMasterViolation: (data: Partial<MasterPelanggaran>) =>
    apiRequest<MasterPelanggaran>('masterViolations', 'create', data),
  updateMasterViolation: (id: string, data: Partial<MasterPelanggaran>) =>
    apiRequest<MasterPelanggaran>('masterViolations', 'update', { id, ...data }),
  deleteMasterViolation: (id: string) =>
    apiRequest<void>('masterViolations', 'delete', { id }),

  getViolations: () => apiRequest<Pelanggaran[]>('violations', 'list'),
  createViolation: (data: { siswaId: string; pelanggaranId: string; tanggal: string; keterangan: string }) =>
    apiRequest<any>('violations', 'create', data),
  deleteViolation: (id: string) =>
    apiRequest<void>('violations', 'delete', { id })
};

export const coachingService = {
  getCoachingList: () => apiRequest<Pembinaan[]>('coaching', 'list'),
  createCoaching: (data: Partial<Pembinaan>) =>
    apiRequest<Pembinaan>('coaching', 'create', data)
};

export const matrixService = {
  getMatrix: () => apiRequest<MatriksStatus[]>('matrix', 'list'),
  updateMatrix: (items: MatriksStatus[]) =>
    apiRequest<MatriksStatus[]>('matrix', 'update', { items })
};

export const userService = {
  getUsers: () => apiRequest<User[]>('users', 'list'),
  createUser: (data: Partial<User>) =>
    apiRequest<User>('users', 'create', data),
  updateUser: (id: string, data: Partial<User>) =>
    apiRequest<User>('users', 'update', { id, ...data }),
  deleteUser: (id: string) =>
    apiRequest<void>('users', 'delete', { id })
};

export const reportService = {
  getDashboardSummary: () => apiRequest<any>('dashboard', 'summary')
};

export const backupService = {
  getBackups: () => apiRequest<BackupLog[]>('backup', 'list'),
  createBackup: () =>
    apiRequest<BackupLog>('backup', 'create'),
  downloadBackup: (filePath: string, filename: string) =>
    apiRequest<Blob>('backup', 'download', { filePath, filename }),
  restoreBackup: (backupData: any) =>
    apiRequest<void>('backup', 'restore', { backupData })
};

export const auditService = {
  getAuditLogs: () => apiRequest<AuditLog[]>('auditLogs', 'list')
};

export const settingsService = {
  getSettings: () => apiRequest<any>('settings', 'get'),
  saveSettings: (settings: Record<string, string>) =>
    apiRequest<void>('settings', 'save', { settings })
};
