import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://gym20.ir",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
};
function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}
function esc(value: unknown): string {
  return String(value ?? "—").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const secretMap = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
const serviceKey = secretMap.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const db = supabaseUrl && serviceKey
  ? createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

async function isActiveOwner(req: Request) {
  const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!bearer || !db) return false;
  const { data, error } = await db.auth.getUser(bearer);
  if (error || !data.user) return false;
  const { data: profile, error: profileError } = await db.schema("gym20")
    .from("profiles").select("role,is_active").eq("id", data.user.id).maybeSingle();
  return !profileError && profile?.role === "owner" && profile.is_active === true;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { ok: false, error: "Method not allowed" });
  const origin = req.headers.get("origin");
  if (origin && !["https://gym20.ir", "https://www.gym20.ir"].includes(origin)) {
    return json(403, { ok: false, error: "Origin not allowed" });
  }
  if (!db) return json(503, { ok: false, error: "تنظیمات امن سرور کامل نیست." });

  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const chatIds = (Deno.env.get("TELEGRAM_CHAT_IDS") || Deno.env.get("TELEGRAM_CHAT_ID") || "")
    .split(",").map(x => x.trim()).filter(Boolean);
  if (!token || !chatIds.length) {
    return json(503, { ok: false, error: "تنظیمات امن تلگرام در سرور کامل نیست." });
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(400, { ok: false, error: "Invalid JSON" }); }

  const test = body.isTest === true;
  let message = "";
  if (test) {
    if (!(await isActiveOwner(req))) return json(401, { ok: false, error: "ورود مدیر فعال لازم است." });
    message = "🧪 <b>پیام آزمایشی GYM20</b>\nاتصال ربات تلگرام با موفقیت برقرار شد. 🌱";
  } else {
    const requestId = String(body.request_id || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
      return json(400, { ok: false, error: "شناسه ثبت‌نام معتبر نیست." });
    }
    const { data: row, error } = await db.schema("gym20")
      .from("public_registration_requests")
      .select("id,full_name,phone,birth_date,notes,selected_styles,age_group,class_type,total_sessions,payment_confirmed")
      .eq("id", requestId).maybeSingle();
    if (error) {
      console.error("registration lookup failed", error);
      return json(503, { ok: false, error: "بررسی ثبت‌نام در پایگاه داده ناموفق بود." });
    }
    if (!row || row.payment_confirmed !== true) {
      return json(404, { ok: false, error: "ثبت‌نام تأییدشده‌ای با این شناسه پیدا نشد." });
    }
    const classNames: Record<string,string> = { normal: "عمومی", semi: "نیمه‌خصوصی", private: "خصوصی", vip: "VIP" };
    const ageNames: Record<string,string> = { adult: "بزرگسال", kids: "کودک" };
    message = [
      "🔔 <b>ثبت‌نام جدید GYM20</b>",
      "",
      "👤 <b>نام:</b> " + esc(row.full_name),
      "📱 <b>موبایل:</b> " + esc(row.phone),
      "🎂 <b>تاریخ تولد:</b> " + esc(row.birth_date || "ثبت نشده"),
      "🥋 <b>سبک‌ها:</b> " + esc(Array.isArray(row.selected_styles) ? row.selected_styles.join("، ") : "ثبت نشده"),
      "👥 <b>رده سنی:</b> " + esc(ageNames[row.age_group] || row.age_group),
      "🏷️ <b>نوع کلاس:</b> " + esc(classNames[row.class_type] || row.class_type),
      "📅 <b>جلسات:</b> " + esc(row.total_sessions),
      "📝 <b>توضیحات:</b> " + esc(row.notes || "ندارد"),
    ].join("\n");
  }

  const results = await Promise.all(chatIds.map(async chat_id => {
    try {
      const response = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id, text: message, parse_mode: "HTML", disable_web_page_preview: true }),
      });
      const result = await response.json().catch(() => ({}));
      return { ok: response.ok && result.ok === true, description: result.description || null };
    } catch (error) {
      console.error("telegram request failed", error);
      return { ok: false, description: "Telegram API connection failed" };
    }
  }));
  const failed = results.filter(x => !x.ok);
  if (failed.length) {
    return json(502, {
      ok: false,
      error: "ارسال پیام تلگرام برای یک یا چند مقصد ناموفق بود.",
      detail: failed.map(x => x.description || "خطای Telegram API").join("؛ "),
      sent: results.length - failed.length,
      total: results.length,
    });
  }
  return json(200, { ok: true, sent: results.length });
});
