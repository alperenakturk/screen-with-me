# Panel probe (card PNL0, throwaway)

A tiny unpacked extension that answers the open questions of
`docs/internal/research/extension-model.md` §6 in the owner's real Chrome, Edge and Brave: toolbar click and
in-page opening of `chrome.sidePanel`, the panel in F11 / window / element fullscreen, Document PiP from the panel,
the microphone in the panel, install permission text (`optional_host_permissions` vs `<all_urls>`), panel width and
per-window vs per-tab behaviour. The panel is a checklist with ✅ / ❌ and "Copy results".

- Not part of `apps/extension`, the site bundle or any npm workspace. Delete this folder and
  `apps/web/public/probe/` once the Planner has the results.
- Build (after changing `src/`): `node tools/panel-probe/build.mjs` → `tools/panel-probe/dist/` (two variants, not
  committed) and `apps/web/public/probe/panel-probe.zip` (committed, served at `/probe/panel-probe.zip`).
- Owner steps: `README.txt` (inside the zip).
- `src/clip.webm`: 12 s generated test pattern (ffmpeg `testsrc2` + sine), no third-party content.
- Content script and the card iframe run only on `plyr.io` and `videojs.com` (legal player demos).
