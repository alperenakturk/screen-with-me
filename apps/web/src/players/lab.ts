import type { PlayerAdapter } from '@swm/shared/player';
import type { Media } from '@swm/shared/protocol';
import { parseMediaInput } from '@swm/shared/media';
import { debugHooks } from '../debug-lab.ts';

/**
 * Card SRC3: the Test Lab's `player.<kind>` commands for the sources that play without the extension. Each one reads a
 * link (the command's argument, else a fixture link of that kind), writes what the site makes of it (the kind it would
 * play as) and what plays here now (kind, position, paused) into the log. Nothing is loaded for the room, so the lab's
 * sweep can run them safely. Titles and help lines live in `ui/lab-texts.ts` (the room's JS budget).
 */
const FIXTURES: Record<string, string> = {
  'player.audio': 'https://cdn.example.com/music/track.mp3',
  'player.soundcloud': 'https://soundcloud.com/sample-artist/sample-track',
  'player.twitch': 'https://www.twitch.tv/videos/1234567890',
  'player.live': 'https://kick.com/sample-channel',
  'player.hls': 'https://streams.example.com/live/stream.m3u8',
};

export function registerPlayerLab(now: () => { media: Media | null; player: PlayerAdapter | null }): void {
  debugHooks.register('players', () => ({
    commands: Object.entries(FIXTURES).map(([id, fixture]) => ({
      id,
      tab: 'status' as const,
      run: (arg?: string) => {
        const link = arg?.trim() || fixture;
        const { media, player } = now();
        return JSON.stringify({
          link,
          parsed: parseMediaInput(link),
          now: media ? { kind: media.kind, time: player ? Math.round(player.getTime() * 10) / 10 : null, paused: player?.isPaused() ?? null } : null,
        });
      },
    })),
  }));
}
