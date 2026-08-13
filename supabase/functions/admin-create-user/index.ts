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
        JSON.stringify({ success: false, message: "Sesi tidak terautentikasi (Missing Authorization Token)." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Client for verifying caller token
    const clientSupabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user: caller }, error: userError } = await clientSupabase.auth.getUser();
    if (userError || !caller) {
      return new Response(
        JSON.stringify({ success: false, message: "Token otorisasi tidak valid atau telah kadaluarsa." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify caller role is ADMIN in public.profiles
    const { data: profile } = await clientSupabase
      .from("profiles")
      .select("role, status")
      .eq("id", caller.id)
      .maybeSingle();

    if (!profile || profile.role !== "ADMIN" || profile.status !== "AKTIF") {
      return new Response(
        JSON.stringify({ success: false, message: "Akses Ditolak: Hanya ADMIN yang diizinkan membuat user baru." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { username, nama, password, role } = await req.json();

    if (!username || !password || !nama) {
      return new Response(
        JSON.stringify({ success: false, message: "Username, Nama, dan Password wajib diisi." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const validRole = (role === "ADMIN" ? "ADMIN" : "KESISWAAN");
    const email = `${username.toLowerCase().trim()}@smartpoint.sch.id`;

    // Admin Client with Service Role Key
    const adminSupabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: newUser, error: createError } = await adminSupabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username, nama, role: validRole },
    });

    if (createError || !newUser.user) {
      return new Response(
        JSON.stringify({ success: false, message: "Gagal membuat user: " + (createError?.message || "Kesalahan server") }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Upsert into profiles
    await adminSupabase.from("profiles").upsert({
      id: newUser.user.id,
      username: username.trim(),
      nama: nama.trim(),
      role: validRole,
      status: "AKTIF",
    });

    // Write Audit Log
    await adminSupabase.from("audit_log").insert({
      user_id: caller.id,
      role: "ADMIN",
      action: "CREATE",
      module: "USERS",
      record_id: newUser.user.id,
      description: `Membuat user baru: ${username} (${validRole})`,
    });

    return new Response(
      JSON.stringify({ success: true, message: `User ${username} berhasil dibuat.`, data: { id: newUser.user.id } }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, message: err.message || "Terjadi kesalahan internal server." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
