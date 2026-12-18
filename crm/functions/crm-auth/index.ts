// Staygent CRM sign-in: makes a one-time sign-in link and has the venue's own reply robot email it.
// op "link"   {email, v, back}        anyone (answer never says whether the email exists)
// op "invite" {venue, key, email, back} the venue's robot (its key) adds an owner and emails them a first link
import { createClient } from "jsr:@supabase/supabase-js@2";
const URL = Deno.env.get("SUPABASE_URL")!;
function secret(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"); if (legacy) return legacy;
  try { const o = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); return o.default || Object.values(o)[0] as string; } catch (_) { return ""; }
}
const SR = secret();
const db = createClient(URL, SR, { auth: { persistSession: false, autoRefreshToken: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const BACK_OK = /^(https:\/\/(www\.)?staygent\.ai\/crm\/?|http:\/\/localhost:\d+\/crm\/(index\.html)?)$/;
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const GENERIC = "If that email belongs to a venue, a sign-in link is on its way. It comes from your venue's own email address, usually within a minute.";

async function sendLink(email: string, m: { venue_id: string; engine_url: string; name: string }, back: string, welcome: boolean) {
  const since = new Date(Date.now() - 10 * 60e3).toISOString();
  const { count } = await db.from("outbox").select("id", { count: "exact", head: true }).eq("venue_id", m.venue_id).eq("kind", "login_link").gte("created_at", since).contains("payload", { to: email });
  if ((count || 0) >= 3) return;
  const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email, options: { redirectTo: back } });
  if (error || !data?.properties?.action_link) throw new Error("link failed: " + (error?.message || "no link"));
  await db.from("outbox").insert({ venue_id: m.venue_id, kind: "login_link", payload: { to: email, link: data.properties.action_link, welcome, venue: m.name }, created_by: null });
  if (m.engine_url) { try { await fetch(m.engine_url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ api: "crm" }), redirect: "follow" }); } catch (_) { /* the robot also checks every few minutes */ } }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out({ ok: false }, 405);
  let b: Record<string, string> = {};
  try { b = await req.json(); } catch (_) { return out({ ok: false, msg: "Bad request" }, 400); }
  const email = String(b.email || "").trim().toLowerCase();
  const back = BACK_OK.test(String(b.back || "")) ? String(b.back) : "https://staygent.ai/crm";
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return out({ ok: false, msg: "That email doesn't look right." });
  try {
    if (b.op === "link") {
      const { data: m } = await db.rpc("auth_member", { e: email, s: String(b.v || "") });
      if (m && m.venue_id) await sendLink(email, m, back, false);
      return out({ ok: true, msg: GENERIC });
    }
    if (b.op === "invite") {
      const chk = await db.rpc("robot", { v: b.venue, k: b.key, op: "lead", arg: { id: "" } });
      if (chk.error) return out({ ok: false, msg: "Robot key not valid" }, 403);
      let { data: uid } = await db.rpc("auth_user_id", { e: email });
      if (!uid) { const { data: u, error } = await db.auth.admin.createUser({ email, email_confirm: true }); if (error) throw error; uid = u.user.id; }
      const { data: ok } = await db.rpc("auth_add_member", { v: b.venue, k: b.key, uid });
      if (!ok) return out({ ok: false, msg: "Robot key not valid" }, 403);
      const { data: m } = await db.rpc("auth_member", { e: email, s: "" });
      const { data: v } = await db.from("venues").select("id,engine_url,name").eq("id", b.venue).single();
      await sendLink(email, { venue_id: v.id, engine_url: v.engine_url, name: v.name }, back, true);
      return out({ ok: true, msg: "Invite sent to " + email, member: !!m });
    }
    return out({ ok: false, msg: "Unknown request" }, 400);
  } catch (e) {
    console.error(e);
    return out({ ok: false, msg: "Something went wrong. Try again in a minute." }, 500);
  }
});
