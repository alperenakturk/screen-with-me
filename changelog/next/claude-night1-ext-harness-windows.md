- The Extension page answers "I added it, but the room still says to get the extension" (private windows, another
  Chrome profile, limited site access).
- The cameras' window on the film tab now always starts fully above the film's own controls (it could reach half a
  pixel into them in some browser window sizes).
- The extension now also finds and syncs a film whose player sits in a frame the site builds from a blob: or data:
  address (before, the video showed in the room view but play and pause never reached it).
- On film sites whose player is a web component (archive.org and others), the room view now shows the player itself
  instead of a part of the page around it.
- When a film link's site is down (or the link is wrong), the room now says the film page didn't open, instead of
  telling you to reinstall the extension.
- The extension also finds and syncs a film whose player hides its video in a closed web component.
- When a film link leads to a page that answers with an error (such as 404 Not Found), the film tab now says the link may be wrong instead of asking you to press play.
