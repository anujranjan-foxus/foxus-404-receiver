# DEAD AIR // 404.0 (`404.foxus.pro`)

> FILE 04-A: "The Last Transmission" — A restraint-driven, haunting analog radio receiver and deterministic HTTP 404 handler for `404.foxus.pro`.

---

## 📻 Narrative & Design: FILE 04-A

`404.foxus.pro` is an isolated broadcast node completely decoupled from `foxus.pro`. A late-night coastal radio relay signed off after its final broadcast, leaving one drifting carrier wave running on the transmitter dial.

When a visitor dials an unresolved path (e.g., `/weather/moon`, `/harbour-log/last-ferry`, `/platform-0/midnight`), the server does not return a generic error or redirect. It serves `public/404.html` with a **TRUE HTTP 404 status code**, locking the listener onto a weathered rack receiver stranded between stations.

### Exact FILE 04-A Palette
- **Blackout Cabinet:** `#12090c`
- **Station Lettering (Bone-White):** `#f1e6d6`
- **Recording Ink (Red):** `#ff5c61`
- **Tuning Phosphor (Green):** `#9dff7a`
- **Muted Coastal Text:** `#a89b8e` (high contrast, never unreadable)

---

## 📁 Repository Architecture

```
404-foxus-pro/
├── functions/
│   └── [[path]].js             # Cloudflare Pages Function at root: HTTP 404 routing
├── public/
│   ├── index.html              # Station Directory (GET / -> HTTP 200 OK)
│   ├── 404.html                # Haunted Receiver console (missing routes -> HTTP 404)
│   ├── styles.css              # Zero-bloat CSS with FILE 04-A palette & reduced motion
│   ├── receiver.js             # VFO tuner logic, Web Audio carrier engine, 101.3 MHz easter egg
│   └── audio/
│       └── 101-3-fragment.mp3  # Optional audio clip (with clean Web Audio synth fallback)
├── .gitignore                  # Excludes .env, dependencies, build caches
└── README.md                   # System documentation & deployment guide
```

---

## ⚡ Routing Architecture (Cloudflare Pages)

The Cloudflare Pages Function at [`functions/[[path]].js`](file:///C:/Users/DELL/.gemini/antigravity/scratch/404-foxus-pro/functions/[[path]].js) strictly enforces:
1. `GET /` and `/index.html` pass through to `context.next()` so `public/index.html` renders cleanly with **HTTP 200**.
2. Static assets (`/styles.css`, `/receiver.js`, `/audio/*`, `/favicon.ico`) pass through to `context.next()`.
3. Any unresolved single or nested missing path (e.g. `/weather/moon`, `/a/b/c`, `/harbour-log/last-ferry`) fetches `/404.html` via `context.env.ASSETS.fetch` and returns its body with:
   - `status: 404` (never 200 and never a redirect)
   - `content-type: text/html; charset=utf-8`
   - Custom station headers (`x-station-carrier: DEAD-AIR-404.0`)
4. All asset links in HTML use root-relative paths (`/styles.css`, `/receiver.js`) so nested URLs like `/weather/moon/deep` never break asset loading.

---

## 🎛️ Storytelling & Tactile Controls

- **Missing Path Readout:** Displays the visitor's actual path (`window.location.pathname`) cleanly in the header and faceplate.
- **Return to Station Home:** A prominent, reliable direct link pointing strictly to `/` (never relying on `history.back()`).
- **Worn Glass Frequency Scale (88.0–108.0 MHz):**
  - **Default (94.4 MHz):** The night operator's unfinished sign-off log:
    > *“...03:41 AM. Tower beacons steady against the fog. Transmitter shed temperature 41°F. If you are hearing this, the night engineer has signed off. The carrier will drift until morning power down...”*
  - **Easter Egg (101.3 MHz):** Phosphor green (`#9dff7a`) lock-on revealing the night operator's final message and a direct route hint back to `/`:
    > *“To whoever is still scanning the dial: the kettle is still warm on the bench, and the harbour light is cutting through the rain. You are off-route, but you aren't lost. Head back to the home carrier at / whenever you're ready.” — Night Operator*
- **Tactile Inputs:** Range slider, `-0.1` / `+0.1` fine-tuning buttons, and a rotary VFO knob supporting touch drag, mouse drag, click, shift-click, and keyboard arrow keys (`ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, `PageUp`, `PageDown`).
- **Static Tape Note:** Minimal 1-line form persisting notes to `localStorage['foxus_404_note']`.

---

## 🔊 Silent-by-Default Audio & Zero Console Errors

- Loads completely silent (`SOUND: OFF`, `aria-pressed="false"`).
- Clicking `SOUND: ON` initiates Web Audio API nodes:
  - Looping brown-noise radio static filtered by dial frequency.
  - Sub-harmonic carrier tone and capstan flutter.
  - At `101.3 MHz`, smoothly fades in `/audio/101-3-fragment.mp3` with an automatic multi-oscillator resonant synth fallback (528 Hz / 396 Hz / 132 Hz) so there are **zero console errors** if the MP3 is absent.

---

## 🛠️ Local Testing

```bash
# Navigate to project directory
cd 404-foxus-pro

# Run with Wrangler Pages emulation
npx wrangler pages dev public
```

### Verification Checklist:
- `http://localhost:8788/` -> **HTTP 200 OK** (Station Directory)
- `http://localhost:8788/weather/moon` -> **HTTP 404 Not Found** (Receiver Console)
- `http://localhost:8788/harbour-log/last-ferry` -> **HTTP 404 Not Found** (Receiver Console)
- `http://localhost:8788/platform-0/midnight` -> **HTTP 404 Not Found** (Receiver Console)
- `http://localhost:8788/styles.css` -> **HTTP 200 OK**
- `http://localhost:8788/receiver.js` -> **HTTP 200 OK**

---

## 🚀 Cloudflare Pages Deployment

1. **GitHub Connection:**
   Repository: `https://github.com/anujranjan-foxus/foxus-404-receiver`
2. **Build Settings in Cloudflare Pages:**
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `public`
   - **Root directory:** `/` (or leave empty)
3. **Custom Domain:**
   - Attach `404.foxus.pro` in Cloudflare Pages Custom Domains.

---

## 🤖 AI Disclosure

This project was built and refactored with the assistance of Google Antigravity (powered by Gemini models), adhering strictly to the user-specified architectural constraints, FILE 04-A art direction, zero-bloat vanilla principles, and Cloudflare Pages Function standards.
