# Missione: Salva il Natale — Template

Motore per l'avventura grafica interattiva "Missione: Salva il Natale" (Vite + React), pensato per essere riutilizzato per ogni nuovo cliente tramite il pulsante **"Use this template"** di GitHub. La storia è fissa e identica per ogni cliente: l'unica personalizzazione sono il `Narratore` (chi regala) e il `Protagonista` (chi riceve il regalo).

## Onboarding di un nuovo cliente

1. Clicca **"Use this template"** su questa repo per crearne una nuova e indipendente.
2. In `src/config/story.json`, personalizza solo `characters.Narratore` e `characters.Protagonista`: `name` (nome reale), `genere` (`"M"` o `"F"` — le parole del testo che dipendono dal genere si adattano da sole, vedi `CLAUDE.md` → "Narratore/Protagonista and gender-aware text"), `image` (ritratto). Non serve toccare il resto della storia (capitoli, dialoghi, altri personaggi): è fisso.
3. Imposta il campo `"package": 1 | 2 | 3` in `story.json` in base al pacchetto acquistato dal cliente (vedi sotto), se non già impostato.
4. Aggiungi gli asset del cliente (ritratti di Narratore/Protagonista, eventuale musica/sfondo personalizzato) dentro `public/`, nelle sottocartelle `images/`, `videos/`, `audio/`, e referenziali dai percorsi dentro `story.json`. Questa repo-template non usa Git LFS (necessario perché "Use this template" non copia il contenuto reale degli oggetti LFS); se gli asset del cliente sono insolitamente pesanti (es. un video lungo), nella nuova repo — ormai indipendente — puoi comunque attivare Git LFS solo per quei file, senza problemi.
5. Aggiorna anche `index.html`: `<title>`, `og:title`, `og:description` — **non si aggiornano da soli** leggendo `story.json`, perché i crawler di WhatsApp/Facebook (che generano l'anteprima quando si condivide il link) non eseguono JavaScript e leggono solo l'HTML statico. Il titolo della scheda del browser invece *si aggiorna automaticamente* da `story.json` a runtime, quello in `index.html` è solo il valore visto dai crawler/prima del caricamento.
6. Icona: `public/favicon.svg` (tab del browser) e `public/apple-touch-icon.png` + `public/icon-192.png` + `public/icon-512.png` (icona mostrata quando l'app viene "aggiunta alla schermata Home" come PWA, via `public/manifest.webmanifest`) sono generiche di default — se il cliente vuole un'icona personalizzata, sostituisci questi file (stesse dimensioni/formato) e aggiorna il `<link rel="icon">` in `index.html` se cambi anche il favicon.
7. Non serve modificare nessun componente in `src/components/` né il resto di `story.json` — è tutto fisso tranne Narratore/Protagonista.
8. Testa in locale:
   ```
   npm install
   npm run dev
   ```
9. Fai il deploy (es. Vercel/Netlify) puntando al branch principale.

## Pacchetti (`story.json` → `package`)

Il campo `"package"` in `story.json` attiva/disattiva alcune feature tramite `src/config/features.js`:

| Pacchetto | Selezione capitoli dalla home | Versione mobile | Video nei dialoghi |
|---|---|---|---|
| 1 | ✅ | ✅ | ❌ |
| 2 | ❌ | ❌ (schermata "versione mobile non disponibile") | ❌ |
| 3 | ✅ | ✅ | ✅ |

Un dialogo con `type: "video"` in un pacchetto che non include i video viene mostrato semplicemente come testo normale (nessun errore).

## Struttura

- `src/components/` — motore del gioco (non toccare per onboarding standard)
- `src/config/story.json` — storia fissa; **solo `characters.Narratore`/`characters.Protagonista` cambiano** per un nuovo cliente
- `public/` — asset statici (ritratti di Narratore/Protagonista, eventuale musica/sfondo) del cliente
