import type { Media } from '@swm/shared/protocol';

/** YouTube's own small picture of a video. The address is made from the checked id, never taken from an answer. */
export const thumbnail = (id: string, size: 'mq' | 'hq' = 'mq'): string => `https://i.ytimg.com/vi/${id}/${size}default.jpg`;
export const pictureOf = (media: Media): string | null => (media.kind === 'youtube' ? thumbnail(media.id) : null);
