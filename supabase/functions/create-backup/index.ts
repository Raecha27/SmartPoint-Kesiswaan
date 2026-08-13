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
        JSON.stringify({ success: false, message: "Akses Ditolak: Hanya ADMIN yang dapat membuat backup." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const adminSupabase = createClient(supabaseUrl, serviceRoleKey);

    // Fetch data from application tables
    const [
      { data: profiles },
      { data: jurusan },
      { data: kelas },
      { data: siswa },
      { data: master_pelanggaran },
      { data: pelanggaran },
      { data: pembinaan },
      { data: matriks_status },
      { data: settings },
    ] = await Promise.all([
      adminSupabase.from("profiles").select("*"),
      adminSupabase.from("jurusan").select("*"),
      adminSupabase.from("kelas").select("*"),
      adminSupabase.from("siswa").select("*"),
      adminSupabase.from("master_pelanggaran").select("*"),
      adminSupabase.from("pelanggaran").select("*"),
      adminSupabase.from("pembinaan").select("*"),
      adminSupabase.from("matriks_status").select("*"),
      adminSupabase.from("settings").select("*"),
    ]);

    const backupPayload = {
      app: "SmartPointSiswa",
      version: "1.0.0",
      created_at: new Date().toISOString(),
      created_by: caller.id,
      tables: {
        profiles: profiles || [],
        jurusan: jurusan || [],
        kelas: kelas || [],
        siswa: siswa || [],
        master_pelanggaran: master_pelanggaran || [],
        pelanggaran: pelanggaran || [],
        pembinaan: pembinaan || [],
        matriks_status: matriks_status || [],
        settings: settings || [],
      },
    };

    const jsonString = JSON.stringify(backupPayload, null, 2);
    const dateStr = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `SmartPoint_Backup_${dateStr}.json`;
    const filePath = `backups/${filename}`;
    const fileSizeKB = (new TextEncoder().encode(jsonString).byteLength / 1024).toFixed(1) + " KB";

    // Upload to Supabase Storage 'backups' bucket
    const { error: uploadError } = await adminSupabase.storage
      .from("backups")
      .upload(filePath, jsonString, {
        contentType: "application/json",
        upsert: true,
      });

    if (uploadError) {
      return new Response(
        JSON.stringify({ success: false, message: "Gagal menyimpan file backup ke storage: " + uploadError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Save metadata in backup_logs
    const { data: logData, error: logError } = await adminSupabase
      .from("backup_logs")
      .insert({
        filename,
        file_path: filePath,
        file_size: fileSizeKB,
        created_by: caller.id,
        status: "BERHASIL",
      })
      .select()
      .single();

    // Audit Log
    await adminSupabase.from("audit_log").insert({
      user_id: caller.id,
      role: "ADMIN",
      action: "BACKUP",
      module: "SYSTEM",
      record_id: logData?.id || filename,
      description: `Membuat backup database nyata: ${filename} (${fileSizeKB})`,
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: "Backup database berhasil dibuat dan tersimpan aman.",
        data: {
          id: logData?.id,
          filename,
          filePath,
          size: fileSizeKB,
          timestamp: new Date().toISOString(),
          status: "BERHASIL",
        },
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, message: err.message || "Gagal membuat backup." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
