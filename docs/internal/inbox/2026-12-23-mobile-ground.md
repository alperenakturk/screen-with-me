# Phone app, step 0 (card APP2): for the Planner

Two rules of `CLAUDE.md` need a line that only the Planner may write:
1. **§7 "Every new card's Done when includes its Test Lab hook":** add "; the phone app (`apps/mobile`) has its diagnostics page in development builds instead".
2. **§2 map and §8 structure:** add `apps/mobile` "the phone and tablet app (React Native, Expo; own packages, not a workspace): `docs/internal/architecture/mobile.md`".

For the site's sessions:
- `apps/web/public/app-config.json` is read by the app. `min` above a build's number locks that build out, so only the app's sessions change it.
- A failed app job stops its PR; after a push to `main` it only warns, so it never holds back a release of the site.
- The root `workspaces` list names its folders now (`apps/web`, `apps/server`, `apps/extension`); a new site package has to be added there.
- A change in `packages/shared` also runs the app's checks (job `mobile`).
