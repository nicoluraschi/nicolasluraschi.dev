# nicolasluraschi.dev: design notes for editing

Hand-written HTML + one CSS file. No JavaScript, no build step. Direction "H3" (Fraunces), terracotta palette.

## Files
- `index.html`, `how-i-work/index.html`, `style.css`
- `fonts/fraunces-latin.woff2` (+ `OFL.txt`). Self-hosted, latin subset, variable (optical size 9-144, weight 400-700), ~62 KB.

## Rules when editing copy
- Do not add JavaScript, extra fonts, extra accent colours, gradients, shadows or emoji.
- Colours come only from the custom properties in `:root` (light) and the `prefers-color-scheme: dark` block. Never hard-code a colour in markup or in a rule (`scripts/check.py` fails on one, and on gradients and shadows).
- Accent is for links, the pull-quote rule, the focus ring, the section labels (`.sec-h`, the pull-quote label), the stack and toolbox labels (`.stack dt`, `.toolbox dt`), the stack disclosure's summary and its marker (`.stack-more summary`), the `.tag` (accent text and border on `--surface`) and the diagram numbers (`.flow .n`, `.loop .n`). Nothing else: dates, meta lines and notes stay `--muted` (`tests/browser/palette.spec.mjs`).
- `--surface` is tinted toward the accent; it fills image frames, diagram cards and tags.
- Links stay underlined. External links (`https:`) get the arrow automatically; do not add one by hand.
- Tap targets in header/contact links and the stack disclosure's summary stay >= 44px (`min-height: 2.75rem`).
- Keep contrast at WCAG AA or better. If a colour changes, recompute: text 4.5:1, large text and UI 3:1.

## Structure (home)
header > main (hero, Selected work, About, How I work with AI, Experience, Toolbox, Contact) > footer.
- Header: the domain link home on the left; on the right a `nav` labelled "Site" with How I work (`/how-i-work`) and CV (the hero, Contact and footer say "CV (PDF)"; the header's short label keeps the three links on one row down to 320px). With a larger root font the nav wraps below the domain instead of overflowing (`tests/browser/content.spec.mjs`). The essay's header keeps its own two links.
- Section labels: from 70em, a section whose content is `.prose` or `dl.toolbox` (About, How I work with AI, Toolbox, Contact) sets its `.sec-h` in the hero's left column (5fr), level with the first line of its content, which takes the right column (7fr). Selected work and Experience keep the label above, since their items already split 5/7. Narrower screens and print: label above. Sections stay `--space-6` apart (`tests/browser/home-layout.spec.mjs`).
- Hero: `.hero-head` (name, role, location) + `.hero-body` (the lead, at most two sentences; a `p.meta` key-facts line; `ul.links` with CV, LinkedIn and Email, the same targets as Contact). Two columns from 45em.
- About: `.prose` paragraphs, the last one the languages line.
- Footer (both pages): `ul.links` with CV, LinkedIn and Email (the hero's targets, no `.cv`, at the footer's `--text-sm`), then the copyright line.
- How I work with AI: the essay's `.pullquote`, word for word (`tests/browser/content.spec.mjs` compares them), then one `.prose` paragraph and a last `.prose` with the link to `/how-i-work`. Under the `.sec-h` (beside it from 70em, level with "In one line") the pull-quote drops its top margin and keeps the prose measure.
- Work item: `<article class="work">` with `.work-text` and an optional `<figure class="shot">`, whose image links to its own full-size PNG (readable on phones, where it renders small). An item with no figure is valid. Until Winnow and Levity work, each one's text says it is not usable yet and that the screenshot is from its public home page. The `h3` holds the project name and its `.tag`, if any; the domain link follows it as its own line, `p.site`, with no separator. A project's stack is a `dl.stack`, one `div` per layer (`dt` label + `dd` items): Backend, Frontend and AI, those it has, always shown. Then a `details.stack-more`, closed by default, whose `summary` names what it holds and whose own `dl.stack` holds Data & hosting, Quality and Operations. No JavaScript.
- Job: `<article class="job">`; `.job-head` holds the `h3` (title only) and `p.dates`; content is a `ul` or a `p`. Newest first: Independent product work, then the `p.org` line and the Neocoast roles. A `.org` that follows a `.job` gets its own hairline and space above, so it heads the roles below it.
- Toolbox: `dl.toolbox`, one `div` per row (`dt` + `dd`). Add or remove rows freely. From 45em each row is `dt` | `dd`; from 70em the rows stack in the right column.
- Contact: the CV link is `.cv` (largest, bold). It is a text link, not a button.

## Structure (essay)
`body.essay-page` > header > `main.essay` > `article` > `header.essay-head` (h1, the `p.meta` "Last updated" line, lead, pull-quote), `nav.toc` (the contents list), `div.essay-body` (one `section` with an `id` and an `h2` per entry in the contents). Headings: one `h1`, section titles `h2`; a section split into parts gives each an `h3` (Guardrails: "Rules enforced by hooks", "Checks triggered by the change"), set at `--text-lg`, a step below the `h2`, and not listed in the contents.
- Layout: one column with the contents first; from 70em the page is 70rem wide and `nav.toc` is a sticky left column (CSS `position: sticky`). The contents are a native `details`, closed below 70em (its `summary` "Contents" is a 44px tap target); from 70em they are always open, the summary hidden and a plain "Contents" label shown instead (browsers without `::details-content` keep the summary). Prose keeps the 37rem measure; anything with `.diagram` spans the content column. A new section gets a contents link, in the same order.
- `.pullquote` = the one-line takeaway (keep it to one short sentence).
- Diagrams (`.diagram`, cards on `--surface` with a hairline): `ul.roles` (who does what), `ol.flow`, `table.risk` (process sized by risk, a real table with `th scope`; below 45em each row stacks into a card, its lanes labelled from each cell's `data-lane`; a step that is the same in every lane is one `colspan="3"` cell labelled "All lanes"; from 45em the High-risk column is the widest (34%), since it carries the longest cells; its column headers stay short, and the `p.note#risk-note` under it, tied by `aria-describedby`, defines the lanes), `figure.loop` (the cross-review loop: a readable `ol` of numbered cards, one per step, under a `figcaption`), `figure.guards` (what the hooks stop, three plain rules). Their labels stay `--muted`; only the flow and loop numbers take the accent.
- `ol.flow` is a visual summary of the numbered list under it. It is `aria-hidden`, the only diagram that is. Below 45em (screen) it is hidden and the list shows the same chips, at the end of steps 2, 4 and 6; from 45em the list's chips are hidden. If the six steps change, update BOTH the diagram and the list (`tests/browser/essay.spec.mjs` compares them). Chips (`.chip`) mark who decides; keep them to 2-4 words.

## What depends on text length
- Nothing in the layout relies on exact line counts.
- Check by eye after editing: the `.tag` next to a project title (wraps on narrow screens), `.chip` labels in the diagram, and long role titles in `.job h3`.

## Tokens
Type: 14 / 17 / 20 / 24 / 32 / 44px on phone; base 18, lead 24, h3 30, pull quote 40, h1 72px from 45em.
Spacing: 4 / 8 / 12 / 16 / 24 / 40 / 56 / 80px. Measure: 37rem (~68 characters). Breakpoints: 45em; 70em for the essay's contents column and the home section labels.
Light: bg #F6F1EB, surface #ECE0D3, text #1E1915, muted #5C5047, hairline #DDD0C2, accent #A33D1A.
Dark: bg #15110E, surface #241B15, text #F0E8E0, muted #B9A898, hairline #3A2E25, accent #EE9466.
Lowest pair: light accent on surface, 4.99:1. Every rendered text pair is checked in both schemes by `tests/browser/contrast.spec.mjs`.
Font fallback: while Fraunces loads, `"Fraunces fallback"` (body) and `"Fraunces fallback display"` (`h1`, `.pullquote` but not its label, through `--font-display`) are Liberation Serif with `size-adjust` and ascent/descent overrides, so Linux barely moves on the swap. Charter and Georgia (Apple, Windows) are untuned: they already wrap like Fraunces. Nothing changes once Fraunces has loaded. A swap scoring more than 0.02 layout shift at any tested width (only movement inside the 800px-tall viewport counts, as in Core Web Vitals) fails `tests/browser/font-swap.spec.mjs` (CI runs it on Linux); after changing copy above the fold, re-tune if it does.
Print: black on white in either scheme (the only colours outside the tokens, inside `@media print`); no header, skip link or contents; stack disclosures print open, without their summary (Chromium, Safari 18.4+, Firefox 143+); external links show their URL.
Favicon: "NL" monogram in the accent (`favicon.svg`, swaps to the dark accent; `favicon.png` 32px fallback). Link-preview card: `img/og.png`, 1200x630, rendered from `scripts/_og-card.html`.

## Not done yet
- RunHub case study page.
- Font fallback tuning for Android (Noto Serif): not measured.
- Owner review of all the text on both pages (`/` and `/how-i-work/`).
