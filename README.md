# Joyce Lee — Portfolio

Personal portfolio website for Joyce Lee, showcasing selected works.

**Live site:** [joycesqlee.com](https://joycesqlee.com)

## Structure

- `index.html` — Home page with project gallery
- `about.html` — About page
- `project.html` — Individual project template
- `css/` — Stylesheets
- `js/` — JavaScript
- `assets/` — Images and media
- `data/` — Project data
- `editor/` — Built-in content editor

## Content editor

Reveal edit mode with `Ctrl+Shift+E` or `?admin` in the URL, then enter the edit password (the worker secret `EDIT_KEY`; it is not stored in this repo). In edit mode you can change text inline and publish updates to `data/projects.json` via GitHub.

**Images:** For project images, thumbnails, and the About photo, use **Upload from device** in the editor modals (alternative to pasting a URL or repo path). When the publish worker is configured, uploads go through the worker (no browser token needed). Otherwise files are committed via the GitHub API using your stored token. Large images are resized in the browser before upload. The live site may take about a minute to show a newly uploaded file after GitHub Pages redeploys.

**Captions:** Each project image can have a caption shown below the image on the project page. Click the caption text in edit mode to change it inline.

**Crop / Fit:** After choosing a file to upload, an interactive crop tool opens (drag/resize the crop box, or pick an aspect preset). Use **Use full image** to skip cropping. Gallery images also support **Crop / Fit** in edit mode for aspect ratio, fit, and focal point. Thumbnails and the About photo support fit and focal point via **Crop / Fit** on their edit controls.

## Web-sized images

Visitors get compressed copies in `assets/img`, listed in `data/images.json`. After adding images run `python3 scripts/build-images.py` (needs Pillow). Images uploaded in the editor work straight away without it, they are just heavier.

Each project's picture has a drawing behind it (the Drawings view). Which drawing is set in `DRAWINGS` at the top of `js/main.js`. The opening picture changes between five projects; they are listed in `OPENING` in `js/main.js`, with files in `assets/opening`. True pairs (elevation and section, existing and proposed) are set per project as `compare` in `data/projects.json`.

## Setup

No build tools required. Open `index.html` in a browser or deploy to any static hosting provider. The site is currently hosted via GitHub Pages with a custom domain.

### Editor publishing

The built-in editor publishes changes to GitHub. For automated publishing (no token setup for Joyce):

1. Deploy the Cloudflare Worker in `publish-worker/` (`npx wrangler deploy`, then `npx wrangler secret put GITHUB_TOKEN` and `npx wrangler secret put EDIT_KEY`)
2. Set `PUBLISH_API_URL` in `editor/editor.js` to the worker URL (e.g. `https://joyce-portfolio-publish.<account>.workers.dev`)

The worker handles JSON publish (`/publish`) and image uploads (`/upload`) using a server-side GitHub token.

Without the worker, the editor falls back to a manual GitHub token stored in the browser.

## 25th birthday invitation (`25th/`)

A self-contained page at [joycesqlee.com/25th/](https://joycesqlee.com/25th/). Nothing in the portfolio links to it.

- `25th/index.html`, `style.css`, `app.js` — the invitation and RSVP form. The words are in `index.html`.
- `25th/config.js` — date, venue, and `rsvp.endpoint` (where sign-ups are saved). With `endpoint` empty the form falls back to sending the RSVP by WhatsApp.
- `25th/list/` — Joyce's guest list: full names, songs and messages; add someone, edit or remove an entry; and a ready-made message for the people who had already told her directly. Opens with her list key: `joycesqlee.com/25th/list/#k=<key>`.
- People who told Joyce before the page existed are counted as a number (15 to start; she can change it on her list page). `joycesqlee.com/25th/?told=1` is the invitation with the "I'd already told Joyce" box ticked: an entry with that tick takes one of those places instead of adding a new one, so nobody is counted twice.
- `25th/backend/` — the Cloudflare Worker `joyce-25th-rsvp` that stores the sign-ups in a Durable Object (SQLite). The page gets the count and first names; the full list needs the key.

To change the worker: run `node worker.test.mjs` in `25th/backend/`, then `npx wrangler deploy`. The list key is the worker secret `ADMIN_KEY` (`npx wrangler secret put ADMIN_KEY` sets a new one; the old link stops working).

## Git sync (agents and developers)

The live site deploys from `main` on GitHub. To avoid stale or conflicting work:

- **Cursor agents** — Project rule `.cursor/rules/sync-with-origin.mdc` requires `git fetch` / pull at the start of each chat and again before any push or deploy.
- **Manual sync** — Run `./scripts/sync-with-origin.sh` (fast-forward only; fails if you have uncommitted changes).
- **Optional hook** — After clone, run `git config core.hooksPath .githooks` so every `git push` runs the same sync first.

Cursor cannot pull from `origin` between chats automatically; the rule plus optional hook cover that gap.
