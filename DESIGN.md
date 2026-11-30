# v1-vault: design

**Concept: the portfolio is an Obsidian vault.** Every section is a markdown note,
navigated like an editor, with the owner's "cyberpunk mono" identity: near-black
surfaces, mono chrome, uppercase letter-spaced titles with a terminal cursor, and one
accent per section. This round keeps the layout (sidebar, tabs, editor, status bar), the
URL scheme, the metaphor and the 4-accent palette, and **adds the Obsidian features the
metaphor was missing**: real linked notes, a graph view, an outline/backlinks pane,
clickable tags, folder notes, a view header with breadcrumb, a useful status bar, and
wikilink hover previews.

Locked decisions this respects: enhance-don't-replace; light mode is "same room, lights
on"; the boot sequence stays; the site name is "Ishan Rana"; no terminal panel.

**What's new in the final round.** Type is Geist + Geist Mono (`@fontsource-variable`,
self-hosted): sans for prose and UI, mono for chrome, titles, metadata and code; the h1
keeps the uppercase-mono signature, h2s are title case. Icons come from one registry —
Lucide everywhere, real Tabler GitHub / LinkedIn marks and a matching mail glyph for
contact, and the GitHub mark on project sources. Contact is a row of chips sized to the
handle they hold. Graphs: a full-bleed living graph view (canvas + a tiny spring sim),
local graphs that morph between notes, and honest charts (timeline, post shape, the posts
table, where-the-stack-shows-up, tag bars). Motion: note transitions, cursor light and
magnetic controls, draw-on diagrams, a reading-progress ring, folds, toasts — all off
under reduced motion. Diagrams: 15 hand-drawn sketches that restate the two posts, each
with a phone layout that fits one screen.

---

## 1. Palette

Tokens live in `src/index.css`. Every component uses tokens, so light mode follows them
automatically.

### Dark (default)

| token | hex | use | contrast (on base #030303) |
|---|---|---|---|
| `--bg-void` | `#000000` | ribbon, app backdrop | |
| `--bg-base` | `#030303` | editor page | |
| `--bg-surface` | `#080808` | sidebar, status bar, panels | |
| `--bg-raised` | `#0e0e10` | cards, properties, code toolbar | |
| `--bg-code` | `#0a0a0b` | code blocks | |
| `--bg-hover` | `#16161a` | hover rows | |
| `--fg-pure` | `#ffffff` | titles | 20.6:1 |
| `--fg-primary` | `#e0e0e0` | body text | 15.6:1 |
| `--fg-secondary` | `#a6a6a6` | secondary text | 8.5:1 |
| `--fg-muted` | `#8c8c8c` | meta, labels | 6.1:1 (5.4:1 on hover) |
| `--border-main` | `#2a2a2e` | borders | decorative |
| `--accent-primary` | `#00ff9f` mint | **profile**, focus ring, system signals | 15.5:1 |
| `--accent-a` | `#00cfff` cyan | **stack**, wikilinks, tags | 11.2:1 |
| `--accent-b` | `#ff6b35` orange | **projects** | 7.3:1 |
| `--accent-c` | `#bf7fff` purple | **blog** | 7.6:1 |

### Light ("same room, lights on")

Neutral (not warm) greys, so the accents stay clean. Elevation mirrors Obsidian's
own light mode: ribbon `#ededed` < sidebar, tabs, right panel, status bar `#f6f6f6`
< editor `#ffffff`. Cards, popovers and the quick switcher are white and lift with a
soft border and shadow, not a tint.

| token | hex | notes |
|---|---|---|
| `--bg-void` / `--bg-surface` / `--bg-base` / `--bg-raised` | `#ededed` / `#f6f6f6` / `#ffffff` / `#ffffff` | ribbon / chrome / editor / cards |
| `--bg-code` / `--bg-code-bar` / `--bg-inline-code` | `#f8f8f8` / `#f1f1f1` / `#f3f3f3` | the code toolbar sits one step darker than the code |
| `--bg-hover` / `--bg-active` | `#ededed` / `#e6e6e6` | |
| `--fg-pure` / `--fg-primary` / `--fg-secondary` / `--fg-muted` | `#1a1a1a` / `#2b2b2b` / `#4a4a4a` / `#666666` | 17.4 / 14.2 / 8.9 / 5.7:1 on the editor; muted is still 4.6:1 on `--bg-active` |
| `--border-main` / `--border-subtle` / `--border-highlight` | `#e2e2e2` / `#ececec` / `#cfcfcf` | |
| text accents | `#00764a` `#006f9c` `#b8410e` `#8a2be2` | AA on every light surface, hover and active rows included (worst case 4.43:1, orange on `--bg-active`) |
| display/mark accents (`--accent-*-hi`) | `#139b60` `#128eae` `#de4e0f` `#a429fb` | brighter steps of the same hues: 3.6 / 3.8 / 4.0 / 4.9:1 on the editor |

Two accent tiers, because a mint that passes AA as body text on white is a forest
green (it sits at the sRGB gamut ceiling for that hue):

* **Text tier** (`--accent-*`, `--tone`) is used for anything that is read: links,
  tags, property keys, callout titles, heading markers and syntax colours.
* **Display/mark tier** (`--accent-*-hi`, `--tone-hi`) is used only for the 34px note
  titles and their cursor (WCAG large text, 3:1), and for non-text marks: tree icons,
  the active tab and tree rules, tab and code dots, card and lede rules, the
  preview's top rule, the status dot and the boot cursor.

In dark mode both tiers resolve to the same neon, so dark is unchanged.

The purple moved from `#7038c0` to `#8a2be2` (hue 301 instead of 297). It is closer
to the neon `#bf7fff` and less blue, and it still reads 6.0:1. In light mode,
neon-only effects are switched off with tokens: `--glow-k: 0` turns off the graph
and local-graph washes, and `--glow-dot` / `--glow-palette` turn off the status dot
and switcher glows. Card hover uses a neutral lift (`--shadow-card-hover`) instead
of a tinted glow. The drawer shadow is softer (`--shadow-drawer`), the scrim is
lighter, and selection is a pale cyan wash with dark text. Tag pills use cyan text
(`--tag-fg`). `theme-color` is `#f6f6f6`, the colour of the mobile top bar and the
tab strip.

Callout and chip tints are `color-mix(accent 8%, page)`. Titles on tints stay above
4.8:1 in light mode and above 6.8:1 in dark mode.

### Graph marks (validated with the dataviz palette checker)

The neon text accents sit above the chart lightness band in dark mode (OKLCH L
0.70–0.88), and light-mode mint and cyan are too close for marks (ΔE 13.1, where the
floor is 15). So graph nodes use their own steps of the same four hues, checked with
`--pairs all`, since any two nodes can be neighbours.

| | profile | stack | projects | blog | tags |
|---|---|---|---|---|---|
| dark marks | `#13b059` | `#108cb9` | `#d04809` | `#a867e5` | `#6e6e74` |
| light marks | `#33844d` | `#20699a` | `#b8410e` | `#7038c0` | `#8f8f8f` |

* **Dark:** all checks pass. The worst CVD pair is 6.4 (the WARN band).
* **Light:** all checks pass. The worst CVD pair is 6.5.

The WARN band is legal here because every node is direct-labelled, the legend is
always present, and folders and tags differ by shape. Labels use text tokens, never
the series colour. Edges are hairlines one step off the surface. The index under the
canvas doubles as the table view.

## 2. Type

* **Geist** for prose and UI text, **Geist Mono** for chrome, titles, metadata and code.
  Both are the variable builds (`@fontsource-variable/geist`, `…/geist-mono`), self-hosted,
  upright only, so every weight (400 / 500 / 600) comes from one file per subset and
  nothing is synthesized. The h1 keeps the uppercase-mono signature.
* One ladder for every role (tokens in `src/index.css`; px, desktop → phone):

| token | px | roles |
|---|---|---|
| `--fs-label` | 12 | uppercase tracked labels (PROPERTIES, OUTLINE, TAGS, callout titles, CONTACT), kbd — 600, 0.1–0.16em |
| `--fs-meta` | 13 | paths, dates, counts, captions, status bar, tag pills, contact chips, crumbs |
| `--fs-ui` | 14 | tree, tabs, properties, outline, switcher rows, buttons |
| `--fs-code` | 14 → 13 | code blocks (ligatures off) |
| `--fs-small` | 15 | card / MOC descriptions |
| `--fs-callout` | 16 | callout and quote bodies, link cards |
| `--fs-body` / `--lh-body` | 17 / 1.7 → 17 / 1.68 | prose, measure 660px |
| `--fs-lede-post` / `--fs-lede` | 18 / 19 → 17 / 18 | post lede / note lede |
| `--fs-h3` | 18 → 17 | mono 600, `#` marker |
| `--fs-h2` | 22 → 19 | mono 500, authored (title) case — not uppercase — `>` marker |
| `--fs-h1` | 36 → 28 | mono 500, uppercase, 0.06em, blinking `_` |

* Weights: 500 for the active tab, active tree row, current crumb, h1/h2, card titles and
  the active outline entry; 600 for section labels, h3 and code keywords.
* Tabular figures on every count, date and stat (status bar, tree counts, properties
  numbers, badges). Nothing is smaller than 12px.
* h2/h3 markers hang in the gutter, so a wrapped heading lines up with its text; a
  spaced em dash in a heading stays at the end of its line.
* The 100px editor grid is the owner's: a fixed backdrop behind the pane (it does not
  scroll), masked out of the reading column and fading in with distance from it, so it
  shows in wide gutters and never behind text. Phones have no grid.
* Heading markers come from the owner's style: h1 ends in a blinking `_` (blinks 3 times,
  then stays dim), h2 starts with `>`, h3 with `#`. Each takes the section accent.

### Icons

One registry, `src/components/icons.tsx`: `<Icon name="…" size={14|16|18|20} />`.
Lucide (the set Obsidian ships) for every UI glyph, including Obsidian's callout and
property-type icons; Tabler for the GitHub and LinkedIn brand marks and a mail glyph in
the same outline style, so the three contact icons match. Four sizes only — 14 meta, 16
chrome, 18 ribbon, 20 phone bars — and a constant 1.5px rendered line at every size.
Icons are monochrome (no brand colours) and always `aria-hidden`.

### Section tone and glow

Every "active" state takes the current note's section tone (`--tone`): outline entry,
pressed panel toggle, ribbon button, tree row, switcher underline and match highlight.
Mint is reserved for profile, the focus ring and system signals (vault dot, boot).
Neon glow is limited to dark-only signals: the h1 cursor, the active tab's sliding
rule, the reading-progress line, the boot's "mounted" line and the hovered graph node;
light mode switches them off (`--glow-k: 0`).

## 3. Layout grid

* Spacing scale: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 px.
* **Desktop (1200px and up):** ribbon 48 | sidebar 272 | editor (flex) | right panel 288.
  The status bar is an Obsidian 1.x floating block (26px) in the workspace's
  bottom-right corner, so the editor keeps its full height. Tabs (40px) and the view header (40px)
  sit above the scrolling editor. The content column is 660px, centred. The right panel
  opens by default only for long-form notes (profile, tech_stack, posts); once the visitor
  toggles it, that choice sticks (`vault-panel-pref`).
* **Tablet (768 to 1199px):** ribbon, a collapsible sidebar and the editor. The right
  panel opens as an overlay drawer from the view-header button.
* **Mobile (under 768px)** has its own layout:
  * a top app bar (48px) with the files drawer button and a folder/note breadcrumb;
  * no tab strip;
  * a bottom bar (52px plus safe area) with note stats and 44px Search, Graph, Outline
    and Theme buttons;
  * the right panel becomes a bottom sheet;
  * the sidebar becomes a drawer.

## 4. Components

* **Ribbon:** Files toggle, Quick switcher, Graph view, Tags. Each has a tooltip, and
  the current view's button shows as active.
* **File explorer:** notes are real links. Each folder has a chevron (toggle) and a label
  that opens the folder note. A **Tags pane** below (collapsed by default) lists every tag
  with its count.
* **Tabs:** roving tabindex (Left/Right, Home/End, Delete/Backspace closes) and a
  middle-click to close. The × is drawn inside the tab (pointer only), so the tablist owns
  nothing but tabs. Tabs size to their name; at most 7 stay open (the least recently used
  closes first) and an edge fade shows when the strip scrolls. A tab opens in the same
  render as the navigation, so `#anchor` jumps into a note that wasn't open still land.
  404 views never create a tab.
* **View header:** back/forward buttons, then a breadcrumb `Ishan Rana / folder / note`,
  then the panel toggle.
* **Properties:** Obsidian's Properties UI by default — a collapsible PROPERTIES header
  with a count, then 28px rows of [type icon · muted key · value]. Keys are muted; cyan
  stays on links and tags; numbers are white and tabular. The `</>` button flips the
  block to the raw YAML fence (`---`, quoted strings) and the choice persists
  (`vault-props-mode`). On phones only the pinned rows show (profile: role, location,
  contact) until "N more properties".
* **Contact:** derived from `CONTACT` (`src/vault/contact.ts`). Chips are brand glyph +
  handle (`IIIshan`, `ishanrana07`, `ishan@proton.me`), sized to their text: 24px tall,
  32px on touch with a 44px hit area; the full label is the tooltip and the service is in
  the accessible name. Contact appears in the profile properties, the sidebar footer
  (icon buttons, also in the phone drawer), the profile hover preview, the 404 note and
  the quick switcher ("Open GitHub — IIIshan", "Email …").
* **Wikilink:** cyan text. In prose (paragraphs, ledes, lists, the MOC, callouts) the
  `[[ ]]` fold away as in Obsidian's reading view and slide back in over 140ms on hover or
  keyboard focus; in properties, panels, footers and the 404 index they stay visible as
  type labels (never below 12px). On a desktop pointer a link shows a hover preview.
* **Tag pill:** a link to `/tags/:tag`, the one tag style used everywhere (properties, cards, panel, footer). On touch it is 28px tall with a 44px hit area.
* **Callouts:** Obsidian types with Obsidian's own icons, drawn as a 2px left rule over a
  9% tint (no box), mapped from content labels:
  * TL;DR is `abstract` (cyan);
  * Audience is `info` (purple);
  * Key insight is `tip` (mint);
  * Real numbers is `example` (orange);
  * Note is `note` (cyan).
* **Code block:** a figure with a language and copy toolbar. Highlighting uses a
  hand-written escape-first highlighter with one hue: keywords white 600, keys/flags grey,
  comments muted, strings in the note's section tone. The `pre` is focusable so its scroll works from
  the keyboard.
* **Headings** carry ids and a hover anchor. Long notes show the outline in the right
  panel with scrollspy.
* **Linked mentions:** backlinks with their context as plain text ("Map of content ›
  Projects"); notes that only link here through `up:` collapse into one "child notes" row.
  They live in the docked panel at ≥1200px and in the note footer otherwise (never both
  on screen). The footer also lists notes related by shared tags, as tag pills.
* **Project notes:** properties (type, version/status, source as text, up, tags), the
  overview, the tools the description names as a two-column grid of `[[wikilinks]]` into
  `tech_stack#group`, related writing (posts sharing a tag, as cards) and a **local
  graph**: the note in the middle, its links on an inner ring (notes and folders left,
  tags right) and notes reached through its tags beyond them, with the graph view's marks
  and hover.
* **Graph (`/graph`):** full-bleed canvas (`src/viz/graph/`), deterministic layout that
  blooms out from the centre and settles to the same place every time. Pan/zoom (wheel,
  pinch, drag), cursor field (nearby nodes lean away, the hovered one leans in), hover
  or focus highlights neighbours, drag pulls neighbours on springs. Mouse click opens;
  touch taps once to select (card with Open) and again to open. Obsidian-style settings
  panel (filters, labels, arrows, four forces, Animate/Reset; remembered), zoom/fit
  buttons, a legend with counts, and the keyboard index list below the canvas. Labels
  are placed greedily (8 slots, pushed out up to 24px, 6px sideways air between labels);
  only tag labels that collide everywhere hide until highlighted.
* **Local graph:** the same engine at note scale — in project notes and #tag pages
  inline, and in the right panel ("Local graph", between Linked mentions and Tags) for
  every other note, morphing between notes as you navigate.
* **Charts** (`src/viz/charts/`, every value computed from `content.ts`, each also
  available as text or a focusable control; nothing is bigger than the numbers it
  holds): profile **Timeline** (roles as written in years, posts as dots, a today line;
  44px lanes and post targets, labels sit on the page colour and stop short of the today
  line), post **Shape of this post** minimap under the lede (one block per h2, split into
  prose / code / callout runs; each figure is a fixed outlined block with a ◆ tick, counted
  not sized; on a fine pointer a section jumps to its heading, on touch the strip is a
  picture with an **Outline** button that opens the outline sheet), the blog folder's
  **The posts, measured** (one compact table: post × words / read / headings / code, each
  cell a value over a 4px bar on its column's scale; ~230px on a phone), the stack note's
  **Where the stack shows up** (its chip counts below exclude tech_stack itself, so both
  say the same number), and the tags index (56px rows on phones; note names live on the
  tag page) and #tag bar charts.
* **Blog diagrams** (`src/diagrams/`, 15 figures, `{ type: 'diagram' }` blocks in
  `content.ts`): hand-drawn sketches that restate the post they sit in — roughjs
  *generator* paths with a fixed seed per shape (no jitter between reloads), rendered as
  React SVG on a dotted graph-paper panel. Labels in Caveat (hand) and Geist Mono (code,
  IDs, numbers; never below 15 units in the stacked phone layout, which switches on below
  600px of figure width and is capped at 440px wide; never below 14.4 units = 12px in the
  wide layout). Every stacked layout fits one phone screen (≤ ~690px incl. caption at
  390px). `meta.ts` (main bundle) holds each figure's takeaway and both viewBoxes, so the
  figure reserves its exact height up front; the drawing (rough.js + Caveat, a lazy
  `DiagramArt` chunk, ~24 KB gzip) is only built within ~800px of the viewport, and a
  phone builds only its stacked layout. Ink = text greys, fills = blog
  purple; mint = ok / cached / packet, orange = warning / rebuilt, cyan = veth links and
  the response path. Each is a `<figure role="img">` whose aria-label states the takeaway,
  with a `FIG. n` caption; they draw on once as they enter the viewport (strokes ~0.8s with a
  40ms stagger, fills fade; labels are never hidden, so a figure caught mid-draw still
  reads; a figure passed during an outline / palette jump is simply there), a glowing
  packet travels the route in the network and path-walk figures, a redraw button sits
  outside the figure, and the canvas takes the blog-purple cursor light on hover. Reduced
  motion: static, no redraw button. Anything not drawn to scale says so on the figure.
* **Status bar (NH3):**
  * desktop: a floating block with backlinks (opens the panel), words, reading time and
    `⌘K`; vault stats live in the sidebar footer and the theme toggle in the ribbon;
  * mobile turns it into a toolbar.
* **Tabs (HI3):** Obsidian 1.x shape. Inactive tabs are flat with a 16px divider that
  hides beside the hovered/active tab; the active tab is the page itself (radius 8, ear
  curves at both bottom corners, one drop-shadow outline). The tone rule slides between
  tabs; tabs grow in when opened and collapse before they close.
* **Sidebar footer (NH4):** vault glyph, `ISHAN RANA`, note/tag counts, and the three
  contact icons. The vault row opens a small menu: theme, random note, keyboard shortcuts.
* **Ribbon bottom:** keyboard shortcuts and the theme toggle.
* **Quick switcher (⌘K / Ctrl+K):** fuzzy search over notes, headings in every note,
  tags, views and commands. It is a combobox inside a modal dialog. On phones and touch
  screens it has a Cancel button, leaves a strip of scrim to tap, and shows each result
  on two lines (full label, then where it lives).
* **Boot sequence (HI7):** the vault glyph, three typed lines (9ms per character) with
  a 240px progress rule, then `✓ vault mounted · N notes`. On exit the backdrop dissolves
  into the workspace while the glyph flies to the sidebar footer's glyph. About 1.5s, every
  number computed from the data, once per session, skipped under reduced motion, and any
  click, tap or key skips it.
* **Theme:** `public/theme-init.js` (a classic script, allowed by `script-src 'self'`)
  applies the stored theme before first paint, so light mode never flashes black.

## 5. Interaction model and shortcuts

| input | action |
|---|---|
| `⌘K` / `Ctrl+K` | toggle the quick switcher (works even while typing; it is a chord) |
| arrow keys or `⇥`/`⇧⇥`, `↵`, `Esc` in the switcher | move, open, close (Tab never opens anything) |
| `PageUp`/`PageDown`, `Space`, `↑`/`↓`, `Home`/`End` with focus on nothing or the chrome | scroll the note (it scrolls inside the editor pane, not the document) |
| Left/Right, Home/End, Delete on a focused tab | move between tabs, close a tab |
| `Esc` | close the topmost layer: switcher, then sheet/drawer, then preview |
| hover a `[[link]]` (fine pointer) | page preview after 350ms |
| outline item | smooth-scroll to the heading, move focus there and update the URL hash (no history spam) |
| `/` | quick switcher |
| `?` | keyboard-shortcuts dialog (also in the ribbon and the vault menu) |
| `g` then `h` `s` `p` `b` `g` `t` | go to profile, tech_stack, projects, blog, graph, tags; a which-key hint lists the letters while the chord is pending (1.4s) |

Single-key shortcuts never fire while typing in a field, with a modifier held, or while
a dialog is open. Overlays trap focus while they are modal and give focus back to the
element that opened them. The quick switcher shows each command's shortcut as a
right-aligned kbd hint, and touch screens hide every chord hint.

## 5b. Motion and cursor responses

All of it lives in `src/motion/` (plus small component CSS). Only transform, opacity
and custom properties animate; scroll and pointer work is rAF-throttled and writes
styles directly (no React renders). `prefers-reduced-motion` turns everything off: the
view transition is skipped, PointerFx stops, and index.css zeroes durations.

| piece | behaviour |
|---|---|
| Note transitions (HI5) | the router history is wrapped (`motion/viewTransition.ts`) so every pathname change commits inside `document.startViewTransition`. Only the editor pane animates: out 100ms, then in 220ms rising 6px. Tabs, sidebar and panels swap in place. Closing the active tab is one transition (never a flash of "No file is open"). Browsers without the API keep the 200ms enter animation. |
| Inline title | clips in left to right (420ms); the `_` cursor blinks three times, then rests dim, and wakes on hover or focus |
| Cursor spotlight | callouts, code blocks and the quote carry a soft light under the text that follows the mouse; note cards and link cards get a 1px border light instead (fine pointer only) |
| Magnetic controls | `.btn`, contact chips and contact icons lean at most 3px × 2px toward the cursor |
| Press states | every button, chip, tab and tree row squeezes 2–3% on press (mouse and touch) |
| Links | wikilinks and external links draw a full-strength underline left to right on hover, focus or press, over a faint resting rule |
| File tree | icons nudge 2px on hover; the active marker grows from its centre; folders unfold |
| Hover preview (NH5) | inline `[[wikilinks]]` and the footer's prev/next links only — never on note cards, which already show what a preview would. 420px, grows from the link (scale 0.98 → 1, 140ms), tone top rule; path, title, a properties line, the note's real first section (a post's TL;DR callout, the bio, or the description), tags and a new-tab hint |
| Folds (NH2) | every callout title folds its body (grid rows 1fr ↔ 0fr, 200ms); `Audience` starts folded on phones. h2/h3 show a fold chevron in the left gutter (fine pointer); folded headings show a `…` pill, and any jump to folded text unfolds it |
| Reading progress | a 2px tone line under the view header, plus a back-to-top button whose ring fills as you read; only on notes longer than 1.6 screens. On phones the button appears only while scrolling back up (past 1.5 screens) and hides again as you read on, so it never sits on the text |
| Outline | the scroll-spy marker glides between entries (320ms) |
| Toasts | one at a time, bottom centre, announced politely: code copied (with line count), section link copied (heading anchor), email address copied (switcher command) |
| First visit | after the first scroll or 2s idle, the `⌘K` status-bar key (phone: a soft round ring around the Search button) pulses twice until the switcher has been opened once (`vault-cmdk-seen`) |
| Boot log | home page only, ≈1.2s; a deep link (any other path or a #hash) opens straight onto the note |
| Graph (touch) | one finger pans; hold a node 300ms to move it, and it springs home on release (a mouse drop pins it); labels are re-solved against the settled, zoomed picture, and on narrow canvases a #tag label that would crowd a node waits until its node is lit or you zoom in; the selection card is full width with the note's human title, and zoom steps aside while it is open |
| Quick switcher | heading matches gather under their note (≤5 each, then "show N more"), one indented line each on phones |
| Theme | the sun/moon turns over, and colours cross-fade for 260ms instead of snapping |
| 404 (NH7) | the missing note drawn as an unresolved link: hollow dashed node, marching dashed edge, pulsing profile node |

## 6. Route map

| route | note | title |
|---|---|---|
| `/` | `profile.md`, the home note and map of content | Ishan Rana — DevOps Engineer |
| `/stack` | `tech_stack.md` | Tech Stack — Ishan Rana |
| `/projects` | `projects/` folder note | Projects — Ishan Rana |
| `/projects/{ci_pipeline,k8s_monitor,iac_modules}` | project notes | project title — Ishan Rana |
| `/blog` | `blog/` folder note | Blog — Ishan Rana |
| `/blog/{docker_deep_dive,linux_inodes}` | posts (deep-link `#heading-id`) | post title — Ishan Rana |
| `/graph` | graph view | Graph view — Ishan Rana |
| `/tags`, `/tags/:tag` | tag index, tag view | Tags / #tag — Ishan Rana |
| anything else | 404 note (no tab, `noindex`) | Not found — Ishan Rana |

## 7. Data rules

All facts come from `src/data/content.ts`. `src/vault/` derives everything else: the
note index, links and backlinks, tags, headings, word counts and the graph. The derived
values are:

* **Project tags:** only the `STACK` tools literally named in the project description.
* **Counts** (tools, words, links) are computed from the data.
* **Reading time:** posts quote the data verbatim. Other notes compute it at 200 wpm.
* **Project sources** (`meta`) appear as text with the GitHub mark (or a package glyph for
  the registry) and are never turned into guessed URLs.
* **Diagrams and charts** only restate the data: diagram labels, numbers and arrows come
  from the post they illustrate (the multi-stage bars are drawn to scale from the post's
  ~600 MB / ~55 MB; the inode grid uses its `df -i` output). Post word counts measure
  only what the owner wrote (figure captions are not counted).
