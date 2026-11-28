# The Light Portraits · Backoffice Hub

Persoonlijk dashboard met al je webapps op één plek. Per app open je de publieke pagina of ga je direct naar de backoffice. De adressen bewerk je in de app zelf; ze worden centraal bewaard in Vercel Blob, dus je ziet op je Mac en je telefoon hetzelfde.

Beveiligd met één wachtwoord. Na inloggen blijf je 30 dagen ingelogd op dat apparaat.

## Bestanden

| Bestand | Wat |
|---|---|
| `index.html` | Inlogscherm en dashboard |
| `api/login.js` | In- en uitloggen |
| `api/apps.js` | Apps ophalen en opslaan |
| `api/_lib.js` | Wachtwoordcontrole, cookie en opslag |
| `filament/index.html` | Filament Finder (intern): Creality-filament kiezen voor de K2 — op `/filament/` |

## Live zetten

1. **Vercel-project:** vercel.com → **Add New → Project** → kies de repository `Backoffice` → **Deploy**. Framework Preset: "Other".
2. **Blob koppelen:** project → **Storage** → kies je Blob-store (of maak een nieuwe, bij voorkeur **Private**) → **Connect Project**.
   - Is de store **Public**? Voeg dan bij stap 3 ook `BLOB_ACCESS` = `public` toe.
3. **Omgevingsvariabelen:** project → **Settings → Environment Variables**:
   - `ADMIN_PASSWORD` = een sterk wachtwoord (minimaal 8 tekens)
   - `SESSION_SECRET` = een lange willekeurige tekst (optioneel, maakt de login-cookie extra veilig)
4. **Opnieuw deployen:** **Deployments** → drie puntjes bij de bovenste → **Redeploy**.
5. **Eigen adres:** Settings → **Domains** → voeg `backoffice.thelightportraits.nl` toe. Zet bij goedkopewebhoster.nl een **CNAME**-record: naam `backoffice`, waarde `cname.vercel-dns.com`.

## Tip

Open de backoffice op je iPhone in Safari → deelknop → **Zet op beginscherm**. Dan staat hij als app tussen je andere apps.
