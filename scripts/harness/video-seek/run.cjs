// Card CI6: the shared CI test video is seek-safe. A seek into the middle lands there (within 1 s) and plays on from
// it: the server answers byte ranges and the video has a keyframe every second (scripts/ci-test-video.sh).
//   node scripts/harness/video-seek/run.cjs [http://localhost:5300/video.webm]
const { chromium } = require('playwright');

const URL_ = process.argv[2] || 'http://localhost:5300/video.webm';
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(`<video id="v" muted playsinline preload="auto" src="${URL_}"></video>`);
  const meta = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const v = document.getElementById('v');
        const done = () => resolve({ duration: v.duration, seekableEnd: v.seekable.length ? v.seekable.end(0) : 0 });
        setTimeout(() => resolve({ error: 'no metadata within 15 s (is the video server up?)' }), 15000);
        if (v.readyState >= 1) done();
        else v.addEventListener('loadedmetadata', done, { once: true });
        v.addEventListener('error', () => resolve({ error: v.error?.code }), { once: true });
      }),
  );
  check(!meta.error && meta.duration > 30, 'the test video loads', JSON.stringify(meta));
  if (meta.error) {
    await browser.close();
    process.exit(1);
  }
  check(meta.seekableEnd >= meta.duration - 1, 'the whole video is seekable (the server answers ranges)', JSON.stringify(meta));
  for (const target of [30, meta.duration / 2, meta.duration * 0.8, 7.5]) {
    const r = await page.evaluate(
      (t) =>
        new Promise((resolve) => {
          const v = document.getElementById('v');
          const started = performance.now();
          const timer = setTimeout(() => resolve({ timeout: true, at: v.currentTime }), 8000);
          v.addEventListener(
            'seeked',
            () => {
              v.play().catch(() => {});
              // Wait for a frame after the seek: the time it plays on from is where the seek really landed.
              const onFrame = () => {
                clearTimeout(timer);
                v.pause();
                resolve({ at: v.currentTime, ms: Math.round(performance.now() - started) });
              };
              if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(onFrame);
              else v.addEventListener('timeupdate', onFrame, { once: true });
            },
            { once: true },
          );
          v.currentTime = t;
        }),
      target,
    );
    check(!r.timeout && Math.abs(r.at - target) <= 1, `a seek to ${target.toFixed(1)} s lands within 1 s and plays on from there`, JSON.stringify(r));
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ The test video is seek-safe');
  process.exit(fails ? 1 : 0);
})();
