# DEAD AIR // 404.0 (`404.foxus.pro`)

> Standalone, zero-bloat, dark analog broadcast receiver micro-site and deterministic HTTP 404 handler for `404.foxus.pro`.

---

## 📻 Overview

`404.foxus.pro` is an isolated broadcast node completely decoupled from `foxus.pro`. When an unresolved path is requested, the server does not return a generic error or a redirect—it serves `public/404.html` with a **TRUE HTTP 404 status code**, locking the listener onto a haunted rack receiver stranded on phantom frequencies after midnight lockup.

### Key Atmospheric & Technical Pillars

1. **Deterministic HTTP 404 Status:**
   - `GET /` serves `public/index.html` (Signal Archive) with HTTP `200`.
   - Existing static assets (`/styles.css`, `/receiver.js`, `/audio/*`, `/favicon.ico`) serve normally.
   - Any unknown route (e.g. `/lost`, `/late-night/tape-04`, `/room-b/mic-check`, `/signed-off-forever`) returns `public/404.html` with an authentic HTTP `404` status code.
2. **Anti-Slop Hardware Aesthetic:**
   - Zero framework bloat (pure HTML5, CSS3, vanilla JavaScript).
   - Pitch-black void (`#070708` / `#050505`), bone-white lettering (`#ece8df`), muted ash (`#8c8881`), and recording-ink red (`#d92b2b`).
   - Procedural `<canvas>` analog film grain and CRT scanline vignette.
   - **Proximity Flicker:** Tuning from `88.0–108.0 MHz` toward `101.3 MHz` triggers subtle CRT voltage sag, scanline drift, and needle jitter.
   - Strict `@media (prefers-reduced-motion: reduce)` disables all animations, jitter, and loops.
3. **Tactile Controls (Mobile 360px & Desktop):**
   - Universal callsign (`FOXUS-404`) and current `window.location.pathname` readout.
   - Horizontal glass frequency scale with marks at `94.4` and `101.3 MHz`.
   - Continuous range slider, `-0.1` / `+0.1` fine-tuning buttons, and a tactile rotary knob (supports mouse drag, mobile touch drag, click, shift/alt-click, and keyboard arrow navigation).
   - Persistent `localStorage` "Leave a note in the static" log with timestamped entries.
   - All recovery actions strictly route to `/` ("RETURN TO STATION HOME").
4. **Silent-by-Default Web Audio Engine & 101.3 MHz Easter Egg:**
   - Loads completely silent (`SOUND: OFF`, `aria-pressed="false"`).
   - On explicit toggle, generates subtle continuous static and carrier hum via Web Audio API.
   - Tuning to `101.3 MHz` smoothly fades in `/audio/101-3-fragment.mp3` with an automatic multi-oscillator resonant synth fallback (528 Hz / 396 Hz / 132 Hz) so there are zero console errors even if the audio asset is missing.

---

## 📁 Project Architecture

```
404-foxus-pro/
├── public/
│   ├── index.html              # Main Signal Archive page (GET / -> HTTP 200)
│   ├── 404.html                # Haunted Receiver console (missing routes -> HTTP 404)
│   ├── styles.css              # Zero-bloat CSS: CRT grain, proximity flicker, 360px/desktop layout
│   ├── receiver.js             # VFO tuner logic, Web Audio engine, 101.3 MHz easter egg, note log
│   └── audio/
│       └── 101-3-fragment.mp3  # Optional easter egg audio clip (with Web Audio synth fallback)
├── functions/
│   └── [[path]].js             # Cloudflare Pages Function: routing & HTTP 404 status enforcement
└── README.md                   # System documentation & deployment guide
```

---

## 🛠️ Local Testing

### Prerequisites
- Node.js (v18+)
- Wrangler CLI (`npm install -g wrangler` or run directly with `npx wrangler`)

### Run with Cloudflare Pages Emulation
To test the Cloudflare Pages Function locally with true HTTP status routing:

```bash
# Navigate to the project folder
cd 404-foxus-pro

# Start the Pages development server
npx wrangler pages dev public
```

### Verification Checklist
1. **Root Route (`GET /`):**
   - Open `http://localhost:8788/` in your browser.
   - Status code is **200 OK**.
   - The Signal Archive console renders with clickable drift routes and custom launcher.
2. **Missing Route (`GET /late-night/tape-04` or `GET /any/random/path`):**
   - Open `http://localhost:8788/late-night/tape-04`.
   - Inspect Network tab: Status code is **404 Not Found** (never 200, never 301/302).
   - Response header `x-station-carrier: DEAD-AIR-404.0` is present.
   - The receiver console renders displaying `/late-night/tape-04` in the faceplate readout.
3. **Static Assets:**
   - `http://localhost:8788/styles.css` returns **200 OK**.
   - `http://localhost:8788/receiver.js` returns **200 OK**.
   - `http://localhost:8788/audio/101-3-fragment.mp3` returns **200 OK**.
4. **Hardware Controls & Audio:**
   - Click `SOUND: OFF` to toggle audio on.
   - Adjust slider or drag the rotary dial toward `101.3 MHz`.
   - Observe the proximity voltage sag and eerie ghost demodulator readout.

---

## 🚀 Deployment to Cloudflare Pages

1. **Push to GitHub:**
   Commit the repository to GitHub:
   ```bash
   git init
   git add .
   git commit -m "feat: dead air 404 receiver micro-site"
   git remote add origin git@github.com:<your-user>/404-foxus-pro.git
   git push -u origin main
   ```

2. **Connect to Cloudflare Pages:**
   - In Cloudflare Dashboard, go to **Workers & Pages** > **Create application** > **Pages** > **Connect to Git**.
   - Select the repository.

3. **Build Settings:**
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `public`
   - **Root directory:** *(leave empty or `/`)*

4. **Custom Domain:**
   - In the Pages project settings, go to **Custom domains**.
   - Add `404.foxus.pro`. Cloudflare will automatically route DNS and provision the SSL certificate.

---

## ♿ Accessibility & Motion Sensitivity

- **Reduced Motion:** Fully conforms to `prefers-reduced-motion: reduce`. Voltage flicker, needle jitter, CRT drift, and canvas noise are automatically suppressed.
- **Keyboard Navigation:** High-contrast 2px focus rings (`:focus-visible`). Rotary dial supports `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, `PageUp`, `PageDown`, `Home`, and `End`.
- **Screen Readers:** ARIA live region (`aria-live="polite"`) announces recovered signal text as frequencies change.
- **Touch & Mobile:** Touch targets adhere to minimum 44px sizing for comfortable 360px mobile tuning.

---

## 📜 Credits & Disclosures

- **Design Philosophy:** Tactile Broadcast Receiver / Analog Industrial Hardware.
- **Audio Synthesis:** Native Web Audio API procedural brown noise, capstan motor oscillator, and resonant harmonic cluster.
- **License:** MIT.
