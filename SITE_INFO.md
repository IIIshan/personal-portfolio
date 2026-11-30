# v1-vault_FINAL

**What:** TRACK 1 FINAL — Obsidian vault: Geist fonts, Lucide + Tabler brand icons, right-sized blocks, light theme, living graph + real-data charts, animations/cursor responses, 15 hand-drawn sketch diagrams in the posts. Served locally at :5101.

**Status / your verdict:** FINAL

**Git branch (local repo personal-portfolio, uncommitted worktree):** `design/v1-vault`

**Design notes:** `DESIGN.md`

**QA evidence:** `qa/` — screenshots (JPEG, recompressed for the export; `report.json` files still name them `.png`) and QA reports per stage (build, critique-*, final, verify…).

**Run it**

```bash
npm ci            # or: npm install
npm run dev       # → http://127.0.0.1:5173 (loopback only)
npm run build     # → dist/ (what the Dockerfile/Caddy deploy serves)
```

Data lives in `src/data/content.ts` (single source of truth). `node_modules/` and `dist/` are not included.
