#!/usr/bin/env bash
# The test video the CI harnesses play (Tablets, game window heads, the state matrix): a 2-minute testsrc2 webm, served
# at http://localhost:5300/video.webm. GitHub's runner image has no ffmpeg. apt-get can hang for many minutes when
# Ubuntu's mirror is unreachable (11 Nov 2026), so ffmpeg comes from PyPI instead: imageio-ffmpeg (BSD-2-Clause) ships
# a static ffmpeg build. It is used in CI only and never shipped.
# Card CI6: seek-safe. A keyframe every second (-g 24 at 24 fps) and a server that answers byte ranges
# (scripts/harness/video-server.mjs): Python's http.server sent the whole file every time, so Chrome could not seek and
# a seek into the middle snapped back near 0. scripts/harness/video-seek/run.cjs checks it.
set -euo pipefail

# The port to serve from (default 5300). The `e2e` job's film server already holds 5300, so the autoplay harness asks
# for another one: without this the server here cannot bind and the harness silently gets the film server's files.
PORT="${2:-5300}"

ffmpeg_bin=$(command -v ffmpeg || true)
if [ -z "$ffmpeg_bin" ]; then
  py=python3
  if python3 -m venv /tmp/ci-ffmpeg > /dev/null 2>&1; then
    py=/tmp/ci-ffmpeg/bin/python
    timeout 120 "$py" -m pip install -q --disable-pip-version-check imageio-ffmpeg==0.8.1
  else
    timeout 120 python3 -m pip install -q --user --break-system-packages --disable-pip-version-check imageio-ffmpeg==0.8.1
  fi
  ffmpeg_bin=$("$py" -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')
fi

mkdir -p /tmp/vid
[ -s /tmp/vid/video.webm ] || "$ffmpeg_bin" -loglevel error -f lavfi -i testsrc2=size=640x360:rate=24 -t 120 -c:v libvpx -b:v 300k -g 24 -keyint_min 24 /tmp/vid/video.webm
# Card AP1, with the argument `sound`: a second file WITH AN AUDIO TRACK, at http://localhost:5300/sound.webm. A video
# without sound is always allowed to start by itself, so only this one can test the browser's autoplay rule.
if [ "${1:-}" = "sound" ] && [ ! -s /tmp/vid/sound.webm ]; then
  "$ffmpeg_bin" -loglevel error -f lavfi -i testsrc2=size=320x180:rate=10 -f lavfi -i sine=frequency=440:sample_rate=48000 \
    -shortest -t 300 -c:v libvpx -b:v 100k -g 10 -deadline realtime -cpu-used 8 -c:a libopus -b:a 24k /tmp/vid/sound.webm
fi
if ! curl -sf -o /dev/null "http://localhost:$PORT/video.webm"; then
  (node "$(dirname "$0")/harness/video-server.mjs" /tmp/vid "$PORT" > /dev/null 2>&1 &)
  for _ in $(seq 1 20); do curl -sf -o /dev/null "http://localhost:$PORT/video.webm" && break; sleep 0.5; done
fi
# Fail here rather than leave a harness to puzzle over an unreadable video: something else may hold the port.
curl -sf -o /dev/null "http://localhost:$PORT/video.webm" || { echo "::error::nothing serves /video.webm on port $PORT (is another server holding it?)"; exit 1; }
echo "test video at http://localhost:$PORT/video.webm ($ffmpeg_bin)"
