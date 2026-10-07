import crypto from "node:crypto";
import { list, put, get, del } from "@vercel/blob";

// ---------- Antwoorden ----------
export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extraHeaders }
  });
}

// ---------- Inloggen ----------
// Eén wachtwoord (ADMIN_PASSWORD). Na inloggen krijgt de browser een ondertekende
// cookie die 30 dagen geldig is, zodat je op je telefoon niet steeds hoeft in te loggen.
const COOKIE = "tlp_backoffice";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret() {
  return `${process.env.ADMIN_PASSWORD || ""}::${process.env.SESSION_SECRET || ""}::tlp-backoffice`;
}
function sign(value) {
  return crypto.createHmac("sha256", secret()).update(value).digest("hex");
}
function safeEqual(a, b) {
  const ba = Buffer.from(String(a)), bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

export function passwordConfigured() {
  return (process.env.ADMIN_PASSWORD || "").length >= 8;
}

export function checkPassword(input) {
  if (!passwordConfigured()) return false;
  const a = crypto.createHash("sha256").update(String(input || "")).digest("hex");
  const b = crypto.createHash("sha256").update(process.env.ADMIN_PASSWORD).digest("hex");
  return safeEqual(a, b);
}

export function sessionCookie() {
  const exp = String(Date.now() + MAX_AGE * 1000);
  return `${COOKIE}=${exp}.${sign(exp)}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
}
export function clearCookie() {
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

export function isAdmin(request) {
  if (!passwordConfigured()) return false;
  const raw = request.headers.get("cookie") || "";
  const match = raw.split(/;\s*/).find(c => c.startsWith(COOKIE + "="));
  if (!match) return false;
  const [exp, sig] = match.slice(COOKIE.length + 1).split(".");
  if (!exp || !sig || !safeEqual(sig, sign(exp))) return false;
  return Number(exp) > Date.now();
}

// ---------- Opslag (Vercel Blob) ----------
// Moet overeenkomen met hoe je Blob-store is aangemaakt: "private" (aanbevolen) of "public".
const ACCESS = process.env.BLOB_ACCESS === "public" ? "public" : "private";
const PREFIX = "backoffice/apps/";
const KEEP_VERSIONS = 10;

export function storageConfigured() {
  return !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

async function versions() {
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
}

// Elke opslag krijgt een nieuwe bestandsnaam, zodat je nooit een verouderde
// (gecachte) versie ziet. De laatste 10 versies blijven bewaard als historie.
export async function loadApps() {
  const all = await versions();
  if (!all.length) return null;
  const r = await get(all[0].pathname, { access: ACCESS });
  if (!r || r.statusCode !== 200) throw new Error("Kon de opgeslagen adressen niet lezen.");
  return JSON.parse(await new Response(r.stream).text());
}

export async function saveApps(apps) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  await put(`${PREFIX}${stamp}.json`, JSON.stringify(apps, null, 2), {
    access: ACCESS,
    contentType: "application/json",
    addRandomSuffix: true
  });
  try {
    const old = (await versions()).slice(KEEP_VERSIONS).map(b => b.url);
    if (old.length) await del(old);
  } catch (err) {
    console.error("Opruimen oude versies mislukt:", err);
  }
}

// ---------- Controle van wat er binnenkomt ----------
function cleanUrl(u) {
  u = String(u || "").trim().slice(0, 500);
  if (!u) return "";
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  try { const p = new URL(u); return /^https?:$/.test(p.protocol) ? p.href : ""; } catch { return ""; }
}
const text = (v, max) => String(v || "").trim().slice(0, max);

export function normalizeApps(input) {
  if (!Array.isArray(input)) throw new Error("Ongeldige gegevens.");
  return input.slice(0, 30).map((a, i) => ({
    id: /^[a-z0-9-]{1,40}$/.test(a?.id) ? a.id : `app-${Date.now().toString(36)}-${i}`,
    name: text(a?.name, 60) || "Nieuwe app",
    desc: text(a?.desc, 200),
    site: cleanUrl(a?.site),
    admin: cleanUrl(a?.admin)
  }));
}
