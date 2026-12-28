import type { Media } from '@swm/shared/protocol';

/** YouTube's own small picture of a video. The address is made from the checked id, never taken from an answer. */
export const thumbnail = (id: string, size: 'mq' | 'hq' = 'mq'): string => `https://i.ytimg.com/vi/${id}/${size}default.jpg`;
/** How large the video of a pasted link is shown: whole, in the `room` there is under the field (`null`: not measured yet). */
export function linkPicture(wide: number, room: number | null): { width: number; height: number } {
  const most = Math.min(wide, 480);
  const height = Math.min((most * 9) / 16, Math.max(90, room ?? Infinity));
  return { width: Math.round((height * 16) / 9), height: Math.round(height) };
}
export const pictureOf = (media: Media): string | null => (media.kind === 'youtube' ? thumbnail(media.id) : null);
