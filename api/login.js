import { json, checkPassword, passwordConfigured, sessionCookie, clearCookie, isAdmin } from "./_lib.js";

const wait = (ms) => new Promise(r => setTimeout(r, ms));

// Is deze browser ingelogd?
export async function GET(request) {
  return json({ loggedIn: isAdmin(request), configured: passwordConfigured() });
}

// Inloggen met het wachtwoord.
export async function POST(request) {
  if (!passwordConfigured()) {
    return json({ error: "Er is nog geen ADMIN_PASSWORD (minimaal 8 tekens) ingesteld in Vercel." }, 500);
  }
  const { password } = await request.json().catch(() => ({}));
  if (!checkPassword(password)) {
    await wait(800); // vertraagt het raden van wachtwoorden
    return json({ error: "Onjuist wachtwoord." }, 401);
  }
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie() });
}

// Uitloggen.
export async function DELETE() {
  return json({ ok: true }, 200, { "Set-Cookie": clearCookie() });
}
