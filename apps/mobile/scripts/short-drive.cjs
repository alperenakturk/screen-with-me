// Loaded into every Node process of a Windows build (scripts/android.mjs). The build runs on a short drive letter
// because Android's C++ tools break on long paths; Node's realpath and readlink answer with the long path again, so it is turned back.
const fs = require('node:fs');
const { SHORT_DRIVE: drive, SHORT_DRIVE_TARGET: target } = process.env;
if (drive && target) {
  const long = target.toLowerCase();
  const back = (p) => (typeof p === 'string' && p.toLowerCase().startsWith(long) && /^$|^\\/.test(p.slice(long.length)) ? drive + (p.slice(long.length) || '\\') : p);
  const later = (f) => (p, o, c) => { if (typeof o === 'function') { c = o; o = undefined; } return f(p, o, (e, r) => c(e, back(r))); };
  const { realpathSync, realpath } = fs;
  const { native: syncNative } = realpathSync;
  const { native } = realpath;
  const promised = fs.promises.realpath;
  const { readlinkSync } = fs;
  const readlink = fs.promises.readlink;
  fs.realpathSync = Object.assign((p, o) => back(realpathSync(p, o)), { native: (p, o) => back(syncNative(p, o)) });
  fs.realpath = Object.assign(later(realpath), { native: later(native) });
  fs.promises.realpath = async (p, o) => back(await promised(p, o));
  fs.readlinkSync = (p, o) => back(readlinkSync(p, o));
  fs.promises.readlink = async (p, o) => back(await readlink(p, o));
  require('node:module').syncBuiltinESMExports();
}
