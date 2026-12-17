---
name: verify
description: Recipe data for `verify-change`: how to boot, drive and inspect nicolasluraschi.dev. Not invoked on its own; to check a change in the running app, use `verify-change`, which reads this file as data.
---

# Verify nicolasluraschi.dev

A static site: two HTML pages and one stylesheet, no build, no JavaScript, no data. The only surface
is the web UI. Every command is run from the checkout's root.

## Boot
- **Main checkout**: `python3 -m http.server 8000 --bind 127.0.0.1`.
- **Worktree**: a server on `8000` serves the main checkout, not the worktree's changes. Pick a spare
  port in `8100`–`8199` (not `8700`–`8899`, where Playwright derives its test port from the repo
  path) and run the same command with it.
- Port: before starting, `lsof -nP -iTCP:<port> -sTCP:LISTEN`. If it prints a `python3` serving this
  checkout, reuse it; anything else, pick another port. Never kill another process.
- Health check: `curl -fsS -o /dev/null -w '%{http_code}' http://127.0.0.1:<port>/` and the same
  for `/how-i-work/` → `200` within `5` s.
- Seed / fixtures: none; no data, no sign-in.

## Drive, per surface
- **Web UI** — done inside the `ui-reviewer` launch: base URL `http://127.0.0.1:<port>`, no
  sign-in, routes `/` and `/how-i-work/`. Look only at what the change's acceptance criteria say a
  person sees: the copy as rendered, the layout at 320px and 1280px, the dark scheme, keyboard focus
  on what changed, and print preview when print styles change.
- **API**, **Jobs**, **CLI** — none — not driven.

Not repeated by hand: what `AGENTS.md` `## Verification` already checks in `npm run check`
(sideways scroll, section order, axe, contrast, tap targets, palette, font-swap shift, link markers,
print colours). A finding there is a failing check, not a verify note.

## Inspect
- Logs: the server's stdout (one line per request; a `404` names a missing asset or link).
- Data: none.
- The local server serves every file in the checkout; GitHub Pages serves only what `_config.yml`
  does not exclude. A path that loads locally can still 404 in production: `npm run check:static`
  covers that, not this recipe.

## Teardown
Nothing — leave the server up and give the developer its URL.

## Never
- Drive `nicolasluraschi.dev`, `www.nicolasluraschi.dev` or any other remote host.
- Bind to anything but `127.0.0.1`.
- Write anything outside the scratchpad.
