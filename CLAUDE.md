# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A graphic-adventure/visual-novel engine (Vite + React 19) that ships a **fixed, predefined story**: "Missione: Salva il Natale". Unlike a from-scratch client story, this story's content (chapters, dialogues, fixed characters) is the same for every client built from this template — the only per-client customization is the `Narratore` (whoever is giving the gift) and `Protagonista` (whoever is receiving it): their `name`, `genere` (`"M"` or `"F"`), and `image`. Every other character is fixed and always present. See "Narratore/Protagonista and gender-aware text" below before "Building story.json from a raw script", which predates this and no longer describes this repo's onboarding flow.

## Commands

```
npm install      # install dependencies
npm run dev       # start Vite dev server
npm run build     # production build to dist/
npm run preview   # preview the production build
npm run lint      # eslint .
```

There is no test suite/runner configured in this repo. CI (`.github/workflows/build.yml`) runs `npm ci && npm run build` on every push/PR — no lint or test step.

## Architecture

**The entire game is data-driven from `src/config/story.json`.** Components in `src/components/` are the generic "engine" and are not meant to be modified for a normal client onboarding — only `story.json` and the assets it references under `public/` change. See `README.md` for the full onboarding checklist (new repo from template → replace `story.json` → add assets under `public/images|videos|audio/` → test → deploy).

### Story data shape (`src/config/story.json`)

- Top level: `title`, `subtitle`, `backgroundMusic`, `landingPageUrl`, `homeBackground`, `characters`, `chapters`.
- `title` is read at runtime (`App.jsx` sets `document.title` from it on mount), but `index.html`'s `<title>` and `og:title`/`og:description` tags are static HTML and do **not** pick this up — they must be hand-edited separately during onboarding, since share-preview crawlers (WhatsApp/Facebook) read only the static HTML and don't execute JS.
- PWA/home-screen icon: `public/favicon.svg` (browser tab), `public/apple-touch-icon.png` (180x180), `public/icon-192.png`, `public/icon-512.png`, and `public/manifest.webmanifest` (which lists the two PNGs and a generic `name`/`short_name`) ship generic placeholders. These are also static — nothing in `story.json` drives them — so a client-specific icon means replacing those image files (same dimensions) and updating the `<link rel="icon">` in `index.html` to match, same onboarding moment as the title/og tags above.
- `landingPageUrl`: a fixed link back to the template's own service landing page (not client-specific — the same URL across every client repo built from this template). When non-empty, `HomePage` and `EndScreen` each render a "Visita il sito" button linking to it (opens in a new tab); when empty, the button is omitted entirely rather than rendering a dead link.
- `characters`: map of character key → `{ name, image }`. Referenced by dialogue entries via the `character` key.
- `items`: optional, same shape as `characters` (`{ name, image }`), for inanimate things rather than speakers — e.g. an item obtained during the story. Referenced via the optional `item` key on any dialogue entry; when present it takes priority over `character` for what `GameContainer` shows in the character-display area (via `ItemIcon.jsx` instead of `CharacterIcon`), independent of the entry's `type` or dialogue box text. Unlike `CharacterIcon` (image *or* name as a placeholder), `ItemIcon` always shows the caption (`item.name`) and the image on top of it when one exists — items don't "speak", so the name is the point, not a stand-in for missing art.
- `chapters`: ordered array. Each chapter has `id`, `title`, `background`, `dialogues`, and optionally `choices`.
- `chapter.selectable`: optional, defaults to `true`. Set to `false` to hide a chapter from the "Capitoli" picker in `HomePage` while still playing through it normally mid-game — used for the second half of a chapter that was split in two (see "one level of branching per chapter" below), so the picker never drops a player mid-scene, past a choice they never made.
- `background` (chapter-level) and `homeBackground` (top-level) each accept either a plain path string (same image on every device) or `{ desktop, mobile }` (different image per breakpoint, picked via `<picture>`/`<source media>` at `max-width: 768px` in `BackgroundImage.jsx` — no JS viewport detection).
- `dialogues`: ordered array of entries with a `type`. `character` is optional on any entry — omit it for lines nobody actually speaks (sound effects, phone/transition captions like "📞 Nessuna risposta."); `DialogueSystem` drops the `with-title` name tab entirely when there's no `character`, rather than inventing a "Narratore" speaker for things that aren't narration.
  - `"dialogue"` — plain line, shows a "Avanti" (Next) button to advance.
  - `"question"` — has a `choices` array (`{ text, next }`); rendered as buttons. `next` is a key into the chapter's `choices` map, which swaps in a different dialogue array branch (via `GameContainer.handleChoice`). The engine supports only **one level of branching per chapter** — once a branch array ends, the next chapter plays regardless of which branch was taken, there's no "return to the main flow" within the same chapter. If the script needs a bivio that reconverges into shared content afterward, split that chapter into two consecutive chapters with the **same `title`** (invisible seam to the player): the first ends on the `question`, the second (`selectable: false`) holds the shared continuation — reaching the end of any branch naturally advances into it.
  - `"video"` — has `videoPath`; `DialogueSystem` renders `VideoPlayer` instead of advancing via a button, and auto-advances when the video ends (or errors — see `VideoPlayer` below). If `videoPath` is empty (asset not delivered yet), it's treated as a no-op dialogue line instead of rendering `VideoPlayer` — shows a "🎬 Video non ancora disponibile." placeholder and the normal Avanti/Indietro nav, so an unfilled placeholder never soft-locks the player behind a blank fullscreen overlay with nothing to interact with.
  - `"banner"` — no `character`; `DialogueSystem` renders it via `Banner.jsx` in place of the normal text box. Shape: `{ text, variant? }`, `variant` ∈ `"success"` (default) | `"alert"`. For single-line emphasis: achievements, items recovered, warnings, endings unlocked.
  - `"checklist"` — no `character`; renders via `Checklist.jsx`, same presentation mechanism as `"banner"`. Shape: `{ title, text?, items: [{ text, status? }] }`, `status` ∈ `"pending" | "done" | "failed" | "unknown"` (shows ⬜/✅/❌/❓) or omitted (plain bullet — e.g. a stat card with no pass/fail state). For mission checklists, status recaps, item/stat cards.
- Reaching the end of a chapter's dialogue array calls `onDialoguesComplete` → advances to the next chapter index, or calls `onGameComplete` (→ `App` switches to the `EndScreen`) if on the last chapter.

### Narratore/Protagonista and gender-aware text

`story.json.characters` always contains exactly two reserved entries, `"Narratore"` and `"Protagonista"`, each `{ image, name, genere }` where `genere` is `"M"` or `"F"`. These are the only two characters whose `name`/`image`/`genere` change per client (set during onboarding); every other character key in `characters` is fixed as part of the "Missione: Salva il Natale" story and ships the same across clients.

Because `genere` is chosen per client, any story text that grammatically depends on the Narratore's or Protagonista's gender (Italian adjectives/participles like "pronto/pronta") can't be hardcoded — it goes through `src/utils/storyText.js`, which exports:

- `resolveText(text)` — resolves two placeholder forms inside a string: `{{n:formaMaschile|formaFemminile}}` / `{{p:formaMaschile|formaFemminile}}` (`n` = Narratore, `p` = Protagonista) picks the alternative matching that character's configured `genere` (defaults to maschile if `genere` is missing); `{{n.nome}}` / `{{p.nome}}` interpolates that character's configured `name`. Prefer wrapping only the word that actually changes (`"Sei {{p:pronto|pronta}}"`) over duplicating the whole sentence, unless the two forms diverge structurally.
- `getCharacterName(characterKey)` — looks up `characters[characterKey]?.name`, falling back to the raw key. Used for the dialogue speaker name tag instead of rendering the dialogue entry's raw `character` key directly.

Every component that renders story text — `DialogueSystem` (dialogue text, choice labels, speaker name tag), `Banner`, `Checklist` (title/text/item text), `HomePage` (title/subtitle/chapter list), `GameContainer` (chapter indicator), `EndScreen` (`endMessage`), `ItemIcon` (item name) — pipes the relevant string(s) through `resolveText` (and the speaker tag through `getCharacterName`) before rendering. Any new text field added to `story.json` content must do the same if the text could ever reference Narratore/Protagonista gender or name.

On a fresh clone of this template, `characters.Narratore` and `characters.Protagonista` have empty `name`/`image` (and a placeholder `genere`) — the only fields an onboarding session needs to fill in. Don't invent names/images for them beyond what the user provides; a test portrait is fine mid-session but should be cleared back to `""` (and never committed — see `.gitignore`) once the client's real asset arrives or the test is done.

### The fixed cast and items

Every character besides Narratore/Protagonista is part of the story and identical across clients: `Grumpo` (elfo scontroso, risorse umane/logistica del Polo Nord), `Babbo Natale`, `Bussola` (renna navigatrice, orientamento pessimo), `Fiocco` (pupazzo di neve, esperto di magia/tempo smemorato), `Tutti` (usato solo per la battuta corale "NO!" pronunciata da tutto il gruppo insieme). Fixed `items`: `cronostella` (l'orologio magico a forma di stella), `manuale` (il manuale del Cronostella, lasciato al Polo Nord), `regalo` (l'ultimo pacco da consegnare), `tazza` (il contenuto del regalo finale). None of these need onboarding changes.

The story has 3 multi-choice points (Capitolo 1, Capitolo 4 "pausa biscotti", Capitolo 7), each following the same pattern: the question's 3 choices lead to 3 *different* `chapter.choices` branches (not a shared one), and the branches reconverge via a dedicated next chapter — same `title`, `selectable: false` — holding the common continuation. If asked to add a 4th choice point or edit an existing one, follow this same structure rather than converging branches directly into `chapter.choices`.

### Building `story.json` from a raw script

This section predates the fixed "Missione: Salva il Natale" story and does not apply to normal per-client onboarding on this repo anymore — per-client onboarding is just setting `Narratore`/`Protagonista` `name`/`genere`/`image` (see above). It's kept for the (unlikely) case this template is ever re-purposed with a different fixed script from scratch, or a chapter needs to be added/edited and converted from raw prose.

When the user hands over raw story content — a block of pasted dialogue, character lines, scene notes, branching choices, not already structured as JSON — and asks to turn it into the game, generate `src/config/story.json` directly from it instead of asking them to pre-format it. Process:

1. **Characters**: scan for every distinct speaker name. Add one entry per name to `characters` (key = exact name as it appears, `name` = same string, `image: ""`). Asset paths are filled in later during onboarding (see `README.md`), not at this stage.
2. **Chapters**: split wherever the user marks a break (explicit headers like "Capitolo N", a scene change, or similar). If there's no explicit split at all, ask how they want it divided rather than guessing — chapter boundaries drive navigation (`GameContainer.handleNextChapter`) and the chapter-selection list in `HomePage`. Each chapter needs `id` (sequential), `title`, `background: ""`, `dialogues`.
3. **Dialogue lines**: give each a unique sequential `id` and `type: "dialogue"` by default.
4. **Branching points**: if the script marks a choice/bivio, convert it to `type: "question"` with a `choices` array (`{ text, next }`), and put each branch's continuation under that chapter's `choices` map, keyed by a short slug you invent for `next` (e.g. `"good-choice"`, matching the convention already in the sample data). The engine only supports **one level of branching per chapter** (`GameContainer.handleChoice` swaps the whole dialogue array once, see `chapter.selectable` above) — if the script has multiple sequential decisions, or a bivio that **reconverges** into shared content afterward, split into separate chapters at each decision point instead of nesting choices (same `title` across the split, second half `"selectable": false`). Watch for branches that aren't independent — if the script says something like "branches A and B also go through B's content before continuing," duplicate that shared snippet into each branch's array; the engine has no way to let one branch jump into another's content.
5. **Video cues**: if the script marks a point where a video plays, use `type: "video"` with `videoPath: ""` (filled in once the actual file arrives) — this type is a no-op unless the client's `package` includes videos (see feature flags below).
6. **UI/system moments** (achievement unlocked, item recovered, warning, mission checklist, stats card — not spoken by any character) → `type: "banner"` or `type: "checklist"` (see dialogue types above), not plain narrator text. If the moment is specifically about an **object** the story mentions getting/showing (not a speaking character), also add an `items` entry for it (same convention as `characters`: key, `name`, `image: ""`) and set `"item": "<chiave>"` on that dialogue entry — it can sit alongside a `"banner"`/`"checklist"` or a plain `"dialogue"`.
7. **Pure scene directions** (camera/set descriptions with no speaker, e.g. "la cucina, decorazioni natalizie...") are not dialogue — leave them out of `story.json` entirely and list them back to the user as background-art references instead, rather than forcing them into a narrator line.
8. Leave `backgroundMusic`, `landingPageUrl`, `homeBackground`, and `package` untouched if already set; ask for `package` (1/2/3) only if this is the first time `story.json` is being written for this client, or if the content requires a feature (e.g. videos) the current `package` doesn't include. `landingPageUrl` in particular is never client-specific — don't change or clear it when regenerating `story.json` from a new script.
9. All dialogue text, character names, and choice labels stay in Italian (see Language note below) unless the user's script is in another language.
10. If anything is genuinely ambiguous for steps 2 or 4 (where to split, whether branches reconverge) — ask, don't guess; getting chapter structure wrong is expensive to unwind across dozens of dialogue entries. For everything else, make a reasonable call and move on.
11. After writing the file, validate referential integrity before reporting done: every `character` used by a dialogue exists in `characters`, every `item` exists in `items`, every `next` in a `question` has a matching key in that chapter's `choices`, no duplicate `id`s. A throwaway Node script (`require('./src/config/story.json')` + a few loops) catches mistakes that are easy to make by hand across a long script and easy to miss by eye.

This produces only the **content structure** — asset paths (`image`, `background`, `videoPath`, `backgroundMusic`, `homeBackground`) stay empty strings until the client's actual media arrives; wiring those up is the next onboarding step, not part of this one.

### Package-based feature flags (`src/config/features.js`)

The template is sold as 3 packages with different feature sets. `story.json` has a top-level `"package": 1 | 2 | 3` field; `features.js` maps it to `{ chapterSelection, mobileView, videos }` booleans (package 1: chapters + mobile, no video; package 2: none of the three; package 3: all three). Components import `{ features }` from this module to gate: `HomePage` hides the "Capitoli" button when `!features.chapterSelection`; `DialogueSystem` falls back to plain text (no `VideoPlayer`) for `type: "video"` dialogues when `!features.videos`; `App` renders `MobileBlocked` (a black full-screen "versione mobile non disponibile" overlay, CSS-gated to `max-width: 768px`) when `!features.mobileView`, regardless of which screen is active.

### Component flow

- `App.jsx` switches between three screens via a `screen` state (`'home' | 'game' | 'end'`): `HomePage` (title screen), `GameContainer` (the actual playthrough), `EndScreen` (shown via `onGameComplete` after the last chapter, with `ShareButton` + a way back home). No router.
- `GameContainer` is the orchestrator: owns `currentChapter` and `currentDialogues` state, reads chapter data directly from the imported `story.json`, renders `BackgroundImage`, `CharacterIcon`, `DialogueSystem`, and `AudioPlayer`.
- `DialogueSystem` owns the per-chapter dialogue index and decides what to render based on `dialogue.type` (text+Next button / choices / VideoPlayer). It calls back up to `GameContainer` via props (`onChoice`, `onVideoStart/End`, `onDialoguesComplete`, `onDialogueIndexChange`) rather than owning global game state.
- `AudioPlayer` is driven by a `shouldPlay` boolean computed in `GameContainer` as `!isVideoPlaying` — background music auto-pauses only while a video is playing (loops otherwise, including during choice prompts).
- `ShareButton` (used by both `HomePage` and `EndScreen`) tries `navigator.share({ title, url })` first (native OS share sheet); if unavailable, it generates a QR code client-side (`qrcode` package, `QRCode.toDataURL`) pointing at `window.location.href` and shows it in an overlay with a "copy link" fallback — no third-party API call.
- `VideoPlayer` plays inside a centered, framed overlay (`nes-container` styling, scaled to the video's own aspect ratio) rather than jumping to fullscreen; fullscreen is only entered if the user taps the native video controls. Calls `onEnded` (advances the dialogue, exits fullscreen if active) on both normal completion and load errors (broken `videoPath`), so a bad video file doesn't softlock the dialogue.
- `CharacterIcon` and `BackgroundImage` are presentational; both silently render nothing/placeholder when given an empty path, since client `story.json` starts with empty string asset paths. `BackgroundImage` also accepts the `{ desktop, mobile }` shape described above. `ItemIcon` renders in the same character-display area instead of `CharacterIcon` when the current dialogue has an `item` (see `items` above); it silently skips the image when empty but always shows the caption.
- `Banner` and `Checklist` are rendered by `DialogueSystem` in place of the normal text box for `type: "banner"`/`"checklist"` entries (see dialogue types above). Each wraps its content in a native `<dialog>` (nes.css `.nes-dialog` styling) opened non-modally via `dialog.show()` — not `showModal()`, which would make the rest of the page (including the Indietro/Avanti nav) inert. A `pointer-events: none` full-screen dimming layer sits behind the card, and `.dialogue-nav-buttons` is raised above it via `z-index` so the nav row stays undimmed and interactive in its normal position, exactly as for any other dialogue type.

### Styling

Each component has a co-located `.css` file (no CSS modules — plain global-ish class names). UI chrome (dialogue box, buttons) uses `nes.css` (retro 8-bit NES-style UI kit) classes like `nes-container`, `nes-btn`; Bootstrap is also a dependency.

### Assets

Clients' assets (images, video, audio) live under `public/images/`, `public/videos/`, `public/audio/` and are referenced by relative/absolute path strings inside `story.json` (e.g. `chapter.background`, `dialogue.videoPath`, `character.image`, `backgroundMusic`, `homeBackground`). Heavy media is committed as regular git blobs (**not** Git LFS) — GitHub's "Use this template" doesn't copy LFS object content, only pointer files, so a template repo with LFS-tracked assets would hand every new client repo broken media. Don't reintroduce a `.gitattributes` LFS filter **on this template repo** for this reason.

This restriction is specific to the "Use this template" copy step, not to Git LFS in general — a client repo, once created from the template, is an ordinary independent repo and can adopt Git LFS afterwards for its *own* heavy custom assets (e.g. a large client-provided video) without any issue, since nothing further gets templated from it. Mention this as an optional recommendation during onboarding if a client's assets are unusually large; it's not required.

### Language note

All in-repo content (story text, UI strings like "Avanti", code comments, commit messages) is in Italian. Match that when editing `story.json` or user-facing strings unless told otherwise.
