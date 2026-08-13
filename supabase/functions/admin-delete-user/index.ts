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
        JSON.stringify({ success: false, message: "Akses Ditolak: Hanya ADMIN yang diizinkan menghapus user." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { userId } = await req.json();

    if (!userId) {
      return new Response(
        JSON.stringify({ success: false, message: "User ID wajib dispesifikasikan." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (userId === caller.id) {
      return new Response(
        JSON.stringify({ success: false, message: "Operasi ditolak: Anda tidak dapat menghapus akun Anda sendiri." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const adminSupabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: targetProfile } = await adminSupabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();

    if (targetProfile?.role === "ADMIN") {
      const { data: activeAdmins } = await adminSupabase
        .from("profiles")
        .select("id")
        .eq("role", "ADMIN")
        .eq("status", "AKTIF")
        .neq("id", userId);

      if (!activeAdmins || activeAdmins.length === 0) {
        return new Response(
          JSON.stringify({ success: false, message: "Operasi ditolak: Minimal harus tersedia 1 akun ADMIN aktif." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Delete from profiles first
    await adminSupabase.from("profiles").delete().eq("id", userId);

    // Delete from auth.users via Supabase Admin API
    const { error: deleteError } = await adminSupabase.auth.admin.deleteUser(userId);

    if (deleteError) {
      return new Response(
        JSON.stringify({ success: false, message: "Gagal menghapus user dari auth.users: " + deleteError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Audit Log
    await adminSupabase.from("audit_log").insert({
      user_id: caller.id,
      role: "ADMIN",
      action: "DELETE",
      module: "USERS",
      record_id: userId,
      description: `Menghapus user ID: ${userId}`,
    });

    return new Response(
      JSON.stringify({ success: true, message: "User berhasil dihapus secara permanen." }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, message: err.message || "Terjadi kesalahan server." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
