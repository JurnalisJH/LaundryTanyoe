export default async function handler(req, res) {
  if (req.method === "GET") {
    return res.status(200).json({ ok: true, message: "LaundryTanyoe /api/rpc aktif" });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({
      ok: false,
      message: "Environment variable SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diatur di Vercel."
    });
  }

  const { action, payload = {} } = req.body || {};

  const rpcMap = {
    public_landing: "public_get_landing",
    tenant_by_slug: "public_get_tenant_by_slug",
    unified_login: "verify_unified_login",
    tenant_bundle: "tenant_get_bundle",
    tenant_create_order: "tenant_create_order_multi_item",
    tenant_handover: "tenant_handover_order",
    tenant_save_settings: "tenant_save_settings",
    tenant_save_services: "tenant_save_services",
    tenant_feedback: "tenant_submit_feedback",
    tenant_req_sub: "tenant_request_subscription",
    sa_dashboard: "sa_get_dashboard",
    sa_create_client: "sa_create_client_tenant",
    sa_delete_client: "sa_delete_client_tenant",
    sa_action: "sa_manage_action",
    sa_approve_sub: "sa_approve_subscription_request"
  };

  const rpcName = rpcMap[action];
  if (!rpcName) {
    return res.status(400).json({ ok: false, message: `Aksi tidak valid: ${action}` });
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${rpcName}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`
      },
      body: JSON.stringify(payload)
    });

    const rawText = await response.text();
    let parsed = null;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch {
      parsed = { message: rawText };
    }

    if (!response.ok) {
      return res.status(response.status).json({
        ok: false,
        message: parsed?.details || parsed?.hint || parsed?.message || `HTTP ${response.status}`
      });
    }

    const result = Array.isArray(parsed) ? parsed[0] : parsed;
    return res.status(200).json(result || { ok: false, message: "Respons kosong dari database." });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message || "Kesalahan koneksi ke Supabase." });
  }
}
