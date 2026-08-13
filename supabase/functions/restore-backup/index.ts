import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, message: "Sesi tidak terautentikasi." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const clientSupabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user: caller }, error: userError } = await clientSupabase.auth.getUser();
    if (userError || !caller) {
      return new Response(
        JSON.stringify({ success: false, message: "Token otorisasi tidak valid." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: profile } = await clientSupabase
      .from("profiles")
      .select("role, status")
      .eq("id", caller.id)
      .maybeSingle();

    if (!profile || profile.role !== "ADMIN" || profile.status !== "AKTIF") {
      return new Response(
        JSON.stringify({ success: false, message: "Akses Ditolak: Hanya ADMIN yang dapat melakukan restore." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const reqBody = await req.json().catch(() => ({}));
    let backupData = reqBody.backupData;
    const filePath = reqBody.filePath;

    const adminSupabase = createClient(supabaseUrl, serviceRoleKey);

    if (!backupData && filePath) {
      const { data: fileBlob, error: downloadError } = await adminSupabase.storage
        .from("backups")
        .download(filePath);

      if (downloadError || !fileBlob) {
        return new Response(
          JSON.stringify({ success: false, message: "File backup tidak ditemukan di storage: " + (downloadError?.message || "") }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const fileText = await fileBlob.text();
      try {
        backupData = JSON.parse(fileText);
      } catch (pErr) {
        return new Response(
          JSON.stringify({ success: false, message: "Isi file backup bukan format JSON valid." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    if (!backupData || typeof backupData !== "object" || !backupData.tables) {
      return new Response(
        JSON.stringify({ success: false, message: "Struktur file JSON backup tidak valid!" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const tables = backupData.tables;

    // Restore tables
    if (Array.isArray(tables.jurusan) && tables.jurusan.length > 0) {
      await adminSupabase.from("jurusan").upsert(tables.jurusan);
    }
    if (Array.isArray(tables.kelas) && tables.kelas.length > 0) {
      await adminSupabase.from("kelas").upsert(tables.kelas);
    }
    if (Array.isArray(tables.siswa) && tables.siswa.length > 0) {
      await adminSupabase.from("siswa").upsert(tables.siswa);
    }
    if (Array.isArray(tables.master_pelanggaran) && tables.master_pelanggaran.length > 0) {
      await adminSupabase.from("master_pelanggaran").upsert(tables.master_pelanggaran);
    }
    if (Array.isArray(tables.pelanggaran) && tables.pelanggaran.length > 0) {
      await adminSupabase.from("pelanggaran").upsert(tables.pelanggaran);
    }
    if (Array.isArray(tables.pembinaan) && tables.pembinaan.length > 0) {
      await adminSupabase.from("pembinaan").upsert(tables.pembinaan);
    }
    if (Array.isArray(tables.matriks_status) && tables.matriks_status.length > 0) {
      await adminSupabase.from("matriks_status").upsert(tables.matriks_status);
    }
    if (Array.isArray(tables.settings) && tables.settings.length > 0) {
      await adminSupabase.from("settings").upsert(tables.settings);
    }

    // Audit Log
    await adminSupabase.from("audit_log").insert({
      user_id: caller.id,
      role: "ADMIN",
      action: "RESTORE",
      module: "SYSTEM",
      record_id: caller.id,
      description: "Melakukan restore data aplikasi dari file backup JSON.",
    });

    return new Response(
      JSON.stringify({ success: true, message: "Database berhasil direstore dari file backup." }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, message: err.message || "Gagal memulihkan database." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
