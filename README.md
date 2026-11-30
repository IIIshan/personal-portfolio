# Ishan Rana — portfolio vault

> Personal portfolio built as an Obsidian-style vault — dark cyberpunk-mono UI with a ribbon, file tree, tabs, editor pane, outline/backlinks panel, graph view and status bar.

## Design

**Concept: the portfolio is an Obsidian vault.** Every section is a markdown note you navigate like an editor: file explorer, tabs, a view header with breadcrumb, `[[wikilinks]]`, YAML-style properties, `#tags`, an outline/backlinks panel, a graph view and a status bar. The identity is "cyberpunk mono": near-black surfaces, mono chrome, uppercase letter-spaced titles with a terminal cursor, and one accent per section (profile mint, stack cyan, projects orange, blog purple). Light mode is "same room, lights on". Every fact comes from `src/data/content.ts`; links, tags, counts and graphs are derived from it. Full spec: [DESIGN.md](DESIGN.md).

**Run it**

```bash
npm install && npm run dev     # → http://127.0.0.1:5173
npm run build                  # type-checks, then emits dist/
npm run preview                # serve dist/ locally (loopback only)
npm run og                     # re-render public/og-image.png after content changes
```

**Routes**

| Route | Note |
| --- | --- |
| `/` | `profile.md` — home note and map of content |
| `/stack` | `tech_stack.md` (groups deep-link as `/stack#ci_cd`) |
| `/projects`, `/projects/{ci_pipeline,k8s_monitor,iac_modules}` | folder note + project notes (stack, related writing, local graph) |
| `/blog`, `/blog/{docker_deep_dive,linux_inodes}` | folder note + posts (headings deep-link as `#heading-id`) |
| `/graph` | graph view of notes, folders and tags |
| `/tags`, `/tags/:tag` | tag index and tag views |
| anything else | styled 404 note (`noindex`) |

**Keyboard**

| Keys | Action |
| --- | --- |
| `⌘K` / `Ctrl+K` | open / close the quick switcher (notes, headings, tags, views, commands) |
| `↑` `↓` / `Tab` `Shift+Tab`, `↵`, `Esc` | in the switcher: move, open, close |
| `←` `→`, `Home` `End`, `Delete` | on a focused tab: switch tabs, close the tab |
| `PageUp` `PageDown`, `Space`, `Home` `End` | scroll the note, even when focus is on the chrome or nothing |
| `Esc` | close the topmost layer (switcher, drawer, sheet, preview) |
| `Tab` (first press) | skip link → note content |

There are no single-key shortcuts, so typing is never hijacked.

> **Deploy follow-up for the owner (not changed here):** the `Caddyfile` `@html` matcher only sends `Cache-Control: no-cache` for `/ /stack /projects/* /blog/*`. The newer routes (`/projects`, `/blog`, `/graph`, `/tags`, `/tags/*`) still work through `try_files` but get default caching. Changing the matcher to `@html not path /assets/*` fixes it. Unknown paths are served by the SPA fallback with HTTP 200; the 404 note adds `<meta name="robots" content="noindex">`.

## About

A single-page portfolio designed to look and feel like a code editor. The entire UI is structured around a fake file vault: a collapsible sidebar with folders and markdown "files", browser tabs that track open documents, a main editor area that renders each section, and a minimal status bar.

All personal content lives in **one TypeScript file** (`src/data/content.ts`). The sidebar structure lives in another (`src/data/fileTree.ts`). Update your info, projects, blog entries, or tech stack without ever touching a component.

## Features

- **Obsidian-style vault** — ribbon, file explorer with folder notes, open-note tabs (up to 7, least recently used closes first), view header with breadcrumb + history, status bar (backlinks · words · reading time · ⌘K)
- **Linked notes** — every section is a note with YAML-style properties, `[[wikilinks]]`, `up:` links and *Linked mentions* (backlinks with context; child notes collapse into one row) plus related-by-tag notes
- **Graph view** (`/graph`) — notes, folders and #tags on a full-bleed canvas with a tiny hand-written spring simulation (no d3); hover/focus traces links, click/tap opens, tags filter, keyboard index; on touch one finger pans, a 300ms hold moves a node, and labels are re-solved for the settled picture
- **Charts** — every number computed from `content.ts`: a work timeline, each post's shape (sections, code, ◆ figures), a compact posts table, where the stack shows up, tag bars
- **Blog diagrams** — 15 hand-drawn sketches (rough.js generator, fixed seeds, lazy-loaded with the Caveat font) that restate the two posts; each draws itself in once and has a phone layout that fits one screen
- **Type + icons** — Geist / Geist Mono (self-hosted via @fontsource); Lucide icons through one registry, with Tabler GitHub / LinkedIn / mail marks on contact chips and project sources
- **Project notes** — properties, the stack tools each project names (linked into `tech_stack`), related writing, and a **local graph** of the note's neighbourhood
- **Outline / backlinks / tags panel** — docked at ≥1200px for long-form notes (your toggle is remembered), with scrollspy; drawer on tablets, bottom sheet on phones
- **Tags everywhere** — clickable `#tags`, tag views (`/tags/:tag`) and a tag index (`/tags`); project tags derive from the tools each project names
- **Folder notes** — `/projects` and `/blog` index their notes (status, date, reading time, tags)
- **Quick switcher** — ⌘K / Ctrl+K fuzzy search over notes, every heading, tags, views and commands; heading matches gather under their note (≤5, then "show N more"); a Cancel button on phones
- **Page previews** — hover a wikilink (mouse only) for a preview card (cards never preview themselves)
- **Motion** — note transitions, cursor light, magnetic buttons, draw-on diagrams, a reading-progress ring (on phones the back-to-top button only shows while scrolling up), a home-only ≈1.2s boot log; all off under `prefers-reduced-motion`
- **Long-form reading** — ~75ch measure, Obsidian callout types with icons, heading anchors, highlighted code blocks with copy and an overflow cue
- **Designed mobile layout** — top app bar, files drawer, bottom toolbar, outline sheet, 44px touch targets
- **Light mode** — "same room, lights on" (`portfolio-theme` in localStorage, applied before first paint), AA contrast in both themes
- **Accessible** — landmarks, one h1 per page, visible focus, roving-tabindex tabs, focus-trapped dialogs, reduced-motion support, styled 404
- **Single-file content** — everything comes from `src/data/content.ts`; `src/vault/` derives notes, links, tags, headings and the graph
- **Dockerized + CI/CD** — Caddy serves the static build; GitHub Actions deploys on push

## Tech Stack

| Layer       | Technology                          |
| ----------- | ----------------------------------- |
| UI          | React 18, TypeScript                |
| Bundler     | Vite 5                              |
| Routing     | React Router v7                     |
| Styling     | Plain CSS with custom properties    |
| Fonts       | Geist (prose, UI), Geist Mono (chrome, titles, code) — variable, via @fontsource-variable |
| Icons       | lucide-react (UI) + @tabler/icons-react (GitHub, LinkedIn, mail), one registry in `src/components/icons.tsx` |
| Production  | Caddy 2 (auto HTTPS + static serve) |
| CI/CD       | GitHub Actions                      |
| Container   | Docker                              |

## Project Structure

```
src/
├── main.tsx                 # Entry: fonts, theme pre-apply, router
├── App.tsx                  # Shell: view resolution, tabs, panels, history
├── data/
│   ├── content.ts           # ALL personal content (single source of truth)
│   └── fileTree.ts          # Sidebar tree (folder children derived from content)
├── vault/                   # Derived, pure: no facts live here
│   ├── notes.ts             # Note index, wikilinks/backlinks, tags, headings, counts
│   ├── graph.ts             # Graph model, deterministic layout, label placement
│   └── routes.ts            # URL → view, titles, crumbs, status-bar stats
├── shell/                   # Shell context + platform helpers
├── hooks/                   # Media queries, focus trap, scrollspy, copy, theme
├── views/                   # Profile (MOC), stack, project, post, folder, tags, graph, 404
└── components/              # Ribbon, Sidebar, Tabs, ViewHeader, StatusBar, MobileBars,
                             # Editor (note shell, properties, callouts, code), RightPanel,
                             # CommandPalette, HoverPreview, BootSequence
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v22+) or [Docker](https://docs.docker.com/get-docker/)

### Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# App is live at http://127.0.0.1:5173 (loopback only; set VITE_HOST to widen)
```

### Production Build

```bash
# Build the app
npm run build

# Preview production build
npm run preview
```

## Customization

### Content

Edit [`src/data/content.ts`](src/data/content.ts) to update:

| Export        | What it controls                              |
| ------------- | --------------------------------------------- |
| `VAULT_TITLE` | Sidebar header / home link text               |
| `FRONTMATTER` | Key-value metadata block on the profile page  |
| `HERO_TITLE`  | Main heading on the profile page              |
| `TAGS`        | Skill/tag pills below the heading             |
| `BIO`         | Short bio paragraph                           |
| `WORK`        | Work experience entries                       |
| `PROJECTS`    | Project cards                                 |
| `BLOG_INTRO`  | Intro line of the blog folder note            |
| `BLOG`        | Blog post entries                             |
| `STACK`       | Tech stack YAML-style key-value pairs         |
| `CONTACT`     | Contact links                                 |
| `QUOTES`      | Quotes cycled on the home note                |

### Accent Colors

Edit the CSS custom properties in [`src/index.css`](src/index.css):

```css
--accent-primary: #00ff9f;   /* electric mint  */
--accent-a:       #00cfff;   /* cyan blue      */
--accent-b:       #ff6b35;   /* neon orange    */
--accent-c:       #bf7fff;   /* soft purple    */
```

## Deployment

Production runs as a single Docker container using [Caddy](https://caddyserver.com/) for static file serving and automatic HTTPS via Let's Encrypt.

### Architecture

```
GitHub Push → GitHub Actions → VPS (206.189.131.132)
                                        │
                                   ┌────▼────┐
                                   │  Caddy  │  ← serves static files + auto HTTPS
                                   │  :443   │     (runs inside Docker container)
                                   └─────────┘
```

### How It Works

1. **Push to main branch** → Triggers GitHub Actions workflow
2. **GitHub Actions** → SSH into VPS, pull latest code, build Docker image
3. **VPS** → Stops old container, starts new container with new image
4. **Caddy** → Automatically provisions SSL certificates via Let's Encrypt

### Prerequisites

- A VPS running Ubuntu (22.04 or 24.04) with Docker installed
- A domain with DNS A records pointing to the VPS IP
- GitHub repository with the following secrets configured:

| Secret | Description |
|--------|-------------|
| `VPS_HOST` | Your VPS IP address |
| `VPS_USERNAME` | SSH username (e.g., `root`) |
| `VPS_SSH_KEY` | Private SSH key (base64 encoded) |

### First-Time Setup

1. Clone the repository on your VPS:

```bash
mkdir -p ~/Personal_Portfolio
git clone https://github.com/IIIshan/personal-portfolio.git ~/Personal_Portfolio
cd ~/Personal_Portfolio
docker build -t portfolio-web:latest .
docker run -d --name portfolio-web -p 80:80 -p 443:443 -v caddy_data:/data -v caddy_config:/config --restart unless-stopped portfolio-web:latest
```

2. Wait for Let's Encrypt to provision SSL certificates (automatic)

### Updating

Simply push changes to the `main` branch. CI/CD will automatically deploy to your VPS.

### Manual Deploy

To trigger a deployment manually:
1. Go to GitHub repository → Actions
2. Select "Deploy to VPS" workflow
3. Click "Run workflow"

### Key Files

| File | Purpose |
|------|---------|
| `Dockerfile` | Multi-stage build: `node:22-alpine` compiles the app → `caddy:2-alpine` serves `dist/` |
| `Caddyfile` | Static file serving, SPA fallback, gzip, security headers, auto HTTPS |
| `docker-compose.prod.yml` | Production container config with persistent volumes |
| `.github/workflows/deploy.yml` | GitHub Actions workflow for automated deployment |

## License

[MIT](LICENSE)
