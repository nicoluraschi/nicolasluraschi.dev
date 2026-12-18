# AGENTS.md

Shared, cross-agent context for nicolasluraschi.dev. Any AI agent working here reads this file
(Claude Code imports it from CLAUDE.md; other agents read it directly). Project facts live here;
personal working preferences live in the developer's global config.

## What this is
Nicolás Luraschi's personal developer site: who he is, selected work, how he works with AI, and a
CV. It is read by recruiters and hiring managers, so every sentence on it must be true and
defensible in an interview. Text first; the design serves the reading.

## Stack
- Plain static HTML and one CSS file. No framework, no build step, no JavaScript.
- Hosted on GitHub Pages from `main`, custom domain `nicolasluraschi.dev` (apex; `www` redirects).
- Why: `docs/adr/0001-plain-static-html.md`.

## Repo layout
| Path | What |
|---|---|
| `index.html` | Home (`/`) |
| `how-i-work/index.html` | The essay (`/how-i-work`) |
| `style.css` | The only stylesheet |
| `fonts/` | Self-hosted Fraunces (latin subset, variable) and its SIL OFL licence |
| `img/` | Project screenshots, 1280x800; `og.png`, the 1200x630 link-preview card |
| `favicon.svg`, `favicon.png` | "NL" monogram favicon and its 32px PNG fallback |
| `robots.txt`, `sitemap.xml` | Crawl rules (allow all) and the two page URLs |
| `scripts/check.py` | Static site checks (Python stdlib only) |
| `scripts/render-assets.mjs` | Dev-only: renders `img/og.png` (from `scripts/_og-card.html`) and `favicon.png` with Playwright |
| `tests/` | Self-tests for the checks: `test_check.py`, `browser/*.spec.mjs`, `fixtures/` (one defect each) |
| `package.json`, `requirements-dev.txt` | Dev-only toolchain, never served (html-validate, Playwright, axe, coverage) |
| `luraschi-cv.pdf` | Public CV (no references' contact details) |
| `CNAME` | Custom domain for GitHub Pages |
| `_config.yml` | Pages (Jekyll) `exclude` list: every top-level path above except the site's own is never served; `npm run check:static` fails when one is missing |
| `docs/` | Constitution, architecture, ADRs, design references (`docs/design/DESIGN.md`) |

## Commands
| Task | Command |
|---|---|
| Run locally | `python3 -m http.server 8000` → http://localhost:8000 |
| Setup (once) | `npm ci --ignore-scripts && python3 -m venv .venv && .venv/bin/pip install --require-hashes -r requirements-dev.txt && node_modules/.bin/playwright install chromium` |
| Site checks | `npm run check` (static, HTML validity, self-tests with ≥85% coverage, browser checks) |
| External links | `npm run check:external` (network; not in the hook) |
| Secrets | `gitleaks detect --redact` |

The pre-commit hook (`lefthook.yml`) runs gitleaks and, on commits touching HTML or CSS, the fast
static checks (`npm run check:static` and `check:html`: no network, no browser). CI (`.github/workflows/ci.yml`) runs gitleaks over the full
history, then `npm run check` (adds the self-tests and browser checks) and `npm run check:external`.

## Verification

The deterministic check for each area a change can touch. A gate runs the rows for the areas a diff
touches instead of an AI review of finished code; a `gap` row names the tool that would fill it,
and adding one is its own approved change. Browser rows run `npx playwright test` with the files
listed, written below as `pw: <files>` (all under `tests/browser/`).

| Area | Check | Runs in | Checks | Not covered |
|---|---|---|---|---|
| Performance | gap — Lighthouse CI on both pages | — | — | page weight, LCP, CLS beyond the font-swap shift |
| Data and queries | n/a — no database | — | — | — |
| Migrations | n/a — no database | — | — | — |
| Security | `npm run check:static` · `gitleaks detect --redact` | check:static: pre-commit (HTML/CSS commits only, so a new top-level file or a `_config.yml` edit is first checked in CI) · CI; gitleaks: `protect --staged` at pre-commit, `detect` over the history in CI | in `index.html` and `how-i-work/index.html`: no `<script>`, `<style>`, style attribute, `on*` handler or `javascript:` URL; no unexcluded top-level path is published (`_config.yml`); no secret in the history | scripts or handlers in served SVG (`favicon.svg`); files added under a site directory (`img/`, `fonts/`, `how-i-work/`); no CSP (a meta CSP is possible; header-only directives such as `frame-ancestors` are not on GitHub Pages) |
| Robustness | n/a — static files, no runtime input | — | — | — |
| UI | `npm run check:static` · `pw: overflow.spec.mjs home-layout.spec.mjs content.spec.mjs essay.spec.mjs print.spec.mjs font-swap.spec.mjs palette.spec.mjs marker.spec.mjs screenshots.spec.mjs` | check:static: pre-commit (HTML/CSS commits) · CI; pw: CI | CSS colours only through custom properties, no gradients or shadows, black on white in print; no placeholder text or links; no sideways scroll at 320–1280px, layout and section order, the essay's structure, print styles, font-swap shift ≤ 0.02, palette per DESIGN.md, link markers, screenshot links | visual diffs (no screenshot baseline); browsers other than Chromium, including closed stack disclosures in print |
| Accessibility | `npm run check:static` · `pw: a11y.spec.mjs focus.spec.mjs tap-targets.spec.mjs contrast.spec.mjs motion.spec.mjs` | check:static: pre-commit (HTML/CSS commits) · CI; pw: CI | token contrast in both schemes; axe in light and dark mode, visible keyboard focus, 44px tap targets for header and contact links and the stack summaries at 320px, rendered AA contrast, no link transitions under reduced motion | tap size of other links (project, inline, essay contents); animations and non-link transitions under reduced motion; screen-reader announcement order |
| Supply chain | gap — `npm audit` and `pip-audit` (dev toolchain only; nothing is served) | — | — | advisories in the Playwright, html-validate and coverage toolchain |
| API compatibility | n/a — no API | — | — | — |
| Maintainability | `npm run check:html` · `npm run test:py` | check:html: pre-commit (HTML/CSS commits) · CI; test:py: CI | HTML validity; the check script's self-tests at ≥85% coverage | CSS lint |
| Operability | n/a — GitHub Pages serves static files; `npm run check:external` (CI) catches dead outbound links | — | — | — |
| SEO and i18n | `npm run check:static` | pre-commit (HTML/CSS commits only, so a `robots.txt` or `sitemap.xml` edit is first checked in CI) · CI | Open Graph and Twitter tags, a 1200x630 card, favicons, `robots.txt`, a sitemap listing both pages, internal links | ranking and structured data; i18n n/a — English only |

LLM evals and Privacy: no row — the site calls no model and collects nothing (no forms, scripts or
analytics).

## Conventions
- Semantic HTML, mobile-first CSS, light and dark through `prefers-color-scheme`. One font,
  Fraunces (`--font`, and `--font-display` for `h1` and the pull quote, which differ only in the
  fallback shown while it loads), one accent colour.
- The design is final (`docs/design/DESIGN.md`). Don't redesign; flag anything that looks wrong
  before changing it. Key rules:
  - No JavaScript, extra fonts, gradients, shadows or emoji.
  - Colours only from the CSS custom properties; none hard-coded, no inline styles.
  - Accent only on links, the pull-quote rule, the focus ring, section and stack/toolbox labels,
    the stack disclosure's summary, tags and diagram numbers (the list in `DESIGN.md`).
  - WCAG AA in both schemes (text 4.5:1, large text and UI 3:1); visible keyboard focus; header
    and contact links and the stack disclosure's summary keep 44px tap targets.
  - A copy change that affects layout (a longer title, tag or chip, more diagram steps) is named,
    with the smallest CSS change proposed. The diagram and the numbered list under it change
    together.
- Accessibility is a requirement, not a polish step: headings in order, visible focus, sufficient
  contrast in both schemes, `prefers-reduced-motion` honoured.
- Code review scope: gitleaks and the site checks run in hooks and CI. Don't re-report what they
  catch. Review is for copy accuracy against the claims rules, accessibility, and structure.
- Commits & branching: Conventional Commits; branch `<type>/<short-task-name>`, never `main`.
- PRs are small and frequent: green on its own, leaves `main` working, one reviewable concern.
- English everywhere: code, comments, commits, docs and site copy.

## Architecture notes
Key decisions are in `docs/architecture.md`; the weightiest get an ADR in `docs/adr/`.

## Guardrails
- **This repo is public, with its full history.** Never commit private data: no dossier content,
  no client or colleague names, no client metrics, no references' details, no phone number. Copy rules:
  `.claude/rules/content.md`.
- No JavaScript and no new dependencies without flagging them first.
- Product, copy and taste decisions belong to the owner: flag, don't guess.
- Don't weaken a security or CI check to make a build pass.
- Collaboration model: `docs/constitution.md`.
