import { json, isAdmin, storageConfigured, loadApps, saveApps, normalizeApps } from "./_lib.js";

// Ophalen van de opgeslagen apps. Nog niets opgeslagen? Dan gebruikt de pagina zijn standaardlijst.
export async function GET(request) {
  if (!isAdmin(request)) return json({ error: "Niet ingelogd." }, 401);
  if (!storageConfigured()) return json({ apps: null, storage: false });
  try {
    return json({ apps: await loadApps(), storage: true });
  } catch (err) {
    console.error(err);
    return json({ error: "Kon de opgeslagen adressen niet lezen. Probeer het opnieuw." }, 500);
  }
}

// Opslaan van de hele lijst.
export async function PUT(request) {
  if (!isAdmin(request)) return json({ error: "Niet ingelogd." }, 401);
  if (!storageConfigured()) {
    return json({ error: "Opslag is nog niet gekoppeld. Koppel een Vercel Blob-store aan dit project." }, 500);
  }
  try {
    const body = await request.json();
    const apps = normalizeApps(body?.apps);
    await saveApps(apps);
    return json({ ok: true, apps });
  } catch (err) {
    console.error(err);
    return json({ error: "Opslaan mislukt. Controleer de adressen en probeer het opnieuw." }, 400);
  }
}
