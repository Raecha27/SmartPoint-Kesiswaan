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

    // Verify caller role is ADMIN
    const { data: profile } = await clientSupabase
      .from("profiles")
      .select("role, status")
      .eq("id", caller.id)
      .maybeSingle();

    if (!profile || profile.role !== "ADMIN" || profile.status !== "AKTIF") {
      return new Response(
        JSON.stringify({ success: false, message: "Akses Ditolak: Hanya ADMIN yang diizinkan mengedit user." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { userId, username, nama, role, status, password } = await req.json();

    if (!userId) {
      return new Response(
        JSON.stringify({ success: false, message: "User ID wajib dispesifikasikan." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const adminSupabase = createClient(supabaseUrl, serviceRoleKey);

    // Get current profile of target user
    const { data: targetProfile } = await adminSupabase
      .from("profiles")
      .select("role, status")
      .eq("id", userId)
      .maybeSingle();

    if (!targetProfile) {
      return new Response(
        JSON.stringify({ success: false, message: "User target tidak ditemukan." }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const newRole = (role === "ADMIN" ? "ADMIN" : "KESISWAAN");
    const newStatus = (status === "NON_AKTIF" || status === "NONAKTIF" ? "NONAKTIF" : "AKTIF");

    // Protect Last Active ADMIN
    if (targetProfile.role === "ADMIN" && targetProfile.status === "AKTIF" && (newRole !== "ADMIN" || newStatus !== "AKTIF")) {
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

    // Update password if provided
    if (password && password.trim().length > 0) {
      await adminSupabase.auth.admin.updateUserById(userId, {
        password: password.trim(),
      });
    }

    // Update profiles table
    const { error: updateError } = await adminSupabase
      .from("profiles")
      .update({
        username: username?.trim(),
        nama: nama?.trim(),
        role: newRole,
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    if (updateError) {
      return new Response(
        JSON.stringify({ success: false, message: "Gagal memperbarui profil: " + updateError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Audit Log
    await adminSupabase.from("audit_log").insert({
      user_id: caller.id,
      role: "ADMIN",
      action: "UPDATE",
      module: "USERS",
      record_id: userId,
      description: `Memperbarui user: ${username} [Role: ${newRole}, Status: ${newStatus}]`,
    });

    return new Response(
      JSON.stringify({ success: true, message: `User ${username} berhasil diperbarui.` }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, message: err.message || "Terjadi kesalahan server." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
