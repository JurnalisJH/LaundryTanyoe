export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ ok: false, message: "ENV SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum terbaca di Vercel." });
  }

  const { action, payload = {} } = req.body || {};

  const rpcMap = {
    unified_login: "verify_unified_login",
    tenant_login: "verify_tenant_login",
    sa_login: "verify_superadmin_login",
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

    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }

    if (!response.ok) {
      return res.status(response.status).json({
        ok: false,
        message: data?.message || data?.error || `HTTP ${response.status}: ${text.slice(0, 160)}`
      });
    }

    const result = Array.isArray(data) ? data[0] : data;
    return res.status(200).json(result || { ok: false, message: "Respons kosong dari database." });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message || "Kesalahan koneksi server." });
  }
}
