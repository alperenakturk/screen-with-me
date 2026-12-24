# 2026-12-24 Phone app, step 2 "Safety" (card APP6)
- Done: people menu, block, report, private message, host tools, the door, settings, help, "Delete my Moviemigo data". No server, site or shared change. How it works: `architecture/mobile.md`.
- CI: the repository's Actions cache was over its 10 GB, because every pull request of the app saved 1.5 GB of its own. Now only main's nightly run saves it; the build tries once more after a failed download (#1087's failure).
- For the site's sessions: a room that is no longer kept passes to the oldest person there once its host has been away for 20 seconds (`HOST_GRACE_MS`, as for every one-time room). "Delete my data" in the app does that to every room the phone hosts.
- Owner must: the app's id and signing key; yes or no to the MobSF download; the Turkish first sentence; the three undrawn screens; where the games button goes.
- Open: the 30-minute run together (APP3), a real phone, an iPhone. Later, a small server change: own names for the reports "a child may be at risk" and "someone is in danger" (now `other` with that sentence first).
