/**
 * Frame lab commands kept out of the room's chunk (its JS budget), registered by the lab (ui/test-lab.ts).
 */
import { labFail } from '../debug-lab.ts';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/**
 * `video.leave` (card VIDEO-LEAVE): presses the rail's "Leave the video" as a person would (or, with "join", the frame's
 * Join in), then writes what my frame shows, whether a player is still loaded and whether "Join in?" shows.
 */
export async function videoLeave(arg?: string): Promise<string> {
  const join = arg?.trim() === 'join';
  const button = document.getElementById(join ? 'frame-join-btn' : 'dock-leave') as HTMLButtonElement | null;
  const shown = !!button && !button.hidden && button.getClientRects().length > 0;
  if (!shown) throw labFail(join ? { en: '"Join in?" does not show', tr: '"Katılır mısın?" görünmüyor' } : { en: '"Leave the video" does not show (no video of the room plays in my frame)', tr: '"Videodan çık" görünmüyor (çerçevemde odanın bir videosu oynamıyor)' });
  button.click();
  const want = join ? 'video' : 'none';
  for (let i = 0; i < 30 && document.documentElement.dataset.frame !== want; i++) await sleep(100);
  const prompt = document.getElementById('frame-join');
  return JSON.stringify({
    frame: document.documentElement.dataset.frame ?? null,
    player: !!document.querySelector('#player video, #player iframe'),
    joinIn: !!prompt && !prompt.hidden,
    leaveButton: !document.getElementById('dock-leave')?.hidden,
  });
}
