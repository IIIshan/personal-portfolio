# ISHAN'S_ARCHIVE

> Personal portfolio built as a VS Code / Obsidian-style file vault — dark cyberpunk UI with sidebar file tree, tabs, editor pane, and status bar.

<p align="center"><em>screenshot coming soon</em></p>

## About

A single-page portfolio designed to look and feel like a code editor. The entire UI is structured around a fake file vault: a collapsible sidebar with folders and markdown "files", browser tabs that track open documents, a main editor area that renders each section, and a minimal status bar.

All personal content lives in **one TypeScript file** (`src/data/content.ts`). The sidebar structure lives in another (`src/data/fileTree.ts`). Update your info, projects, blog entries, or tech stack without ever touching a component.

## Features

- **VS Code-inspired layout** — sidebar, tabs, editor pane, status bar
- **Data-driven file tree** — collapsible folders with semantic SVG icons and accent colors
- **Client-side routing** — React Router v6 with deep links, back/forward navigation
- **Mobile-responsive** — overlay drawer sidebar with backdrop, focus trap, and auto-close on navigation
- **Accessible** — `:focus-visible` outlines, ARIA roles and labels, keyboard navigation, skip-to-content link, `prefers-reduced-motion` support
- **Single-file content** — edit `content.ts` to update everything; no component changes needed
- **Cyberpunk Mono palette** — four accent colors (mint, cyan, orange, purple) defined as CSS custom properties
- **Dockerized** — runs in Docker containers
- **CI/CD Automated** — automatic deployment via Cloudflare Pages on every push

## Tech Stack

| Layer       | Technology                          |
| ----------- | ----------------------------------- |
| UI          | React 18, TypeScript                |
| Bundler     | Vite 5                              |
| Routing     | React Router v6                     |
| Styling     | Plain CSS with custom properties    |
| Fonts       | Inter (body), JetBrains Mono (UI)   |
| Production  | Cloudflare Pages (edge static hosting)    |
| CI/CD       | Cloudflare Pages Git integration          |
| Container   | Docker (local preview only)               |

## Project Structure

```
src/
├── main.tsx                          # App entry point
├── App.tsx                           # Router, tab state, active file from URL
├── index.css                         # CSS variables, global resets, animations
├── data/
│   ├── content.ts                    # All personal content (profile, projects, blog, stack, contact)
│   └── fileTree.ts                   # Sidebar tree structure, view map, URL-to-file map
└── components/
    ├── GuideLine.tsx                 # Decorative vertical guide lines
    ├── Sidebar/
    │   ├── Sidebar.tsx               # File tree, collapse toggle, mobile overlay drawer
    │   ├── Sidebar.css
    │   ├── TreeItem.tsx              # Recursive tree node (folder / file)
    │   └── icons.tsx                 # Inline SVG icon set
    └── Workspace/
        ├── Workspace.tsx             # Editor + tabs + status bar wrapper
        ├── Tabs.tsx                  # Open file tabs
        ├── StatusBar.tsx             # Bottom status bar
        └── Editor/
            ├── EditorContainer.tsx   # Routes active file to the correct view
            ├── Frontmatter.tsx       # YAML-style metadata block
            ├── ProjectCard.tsx       # Individual project card
            ├── TagContainer.tsx      # Tag pill list
            └── InternalLink.tsx      # Wiki-style internal links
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

# App is live at http://localhost:5173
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
| `BLOG`        | Blog post entries                             |
| `STACK`       | Tech stack YAML-style key-value pairs         |
| `CONTACT`     | Contact links                                 |

### Accent Colors

Edit the CSS custom properties in [`src/index.css`](src/index.css):

```css
--accent-primary: #00ff9f;   /* electric mint  */
--accent-a:       #00cfff;   /* cyan blue      */
--accent-b:       #ff6b35;   /* neon orange    */
--accent-c:       #bf7fff;   /* soft purple    */
```

## Deployment

The site is a static build (`vite build` → `dist/`) hosted on **Cloudflare Pages**. There is no server to maintain: Cloudflare serves the files from its edge, so the site stays up when any individual machine or ISP does not.

### Architecture

```
GitHub push  →  Cloudflare Pages build  →  edge (global)
                 npm ci && npm run build           │
                                          ishanrana.dev  (apex)
                                          www  →  301  →  apex
```

### How It Works

1. **Push to `main`** → Pages builds the project automatically
2. Build command `npm run build`, output directory `dist`
3. **`public/_redirects`** gives the SPA its deep links
4. **`public/_headers`** sets CSP, HSTS, and long-lived caching for `/assets/*`

### The two files that matter

| File | Purpose |
|------|---------|
| `public/_redirects` | SPA fallback. Without it, refreshing `/stack` returns a 404. **Update this whenever you add a route.** |
| `public/_headers` | Security headers and asset caching, translated from the old Caddyfile. |

Routes are declared in `src/data/fileTree.ts`. Every `path:` in that file needs a matching line in `_redirects` — the two are not generated from each other.

There is deliberately no `/* /index.html 200` wildcard. Pages applies redirects even when a static asset matches, so the wildcard would swallow `/assets/*.js` and break the site.

### Local preview

Docker is retained for local use only:

```bash
docker compose up --build      # http://localhost
```

`Dockerfile` and `Caddyfile` are no longer part of the production path.

### Key Files

| File | Purpose |
|------|---------|
| `public/_redirects` | SPA route fallback |
| `public/_headers` | Security headers, asset caching |
| `Dockerfile` | Multi-stage local build: `node:22-alpine` → `caddy:2-alpine` |
| `Caddyfile` | Local preview only |
| `src/data/fileTree.ts` | Route definitions — must stay in sync with `_redirects` |

## License

[MIT](LICENSE)
