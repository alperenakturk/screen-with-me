/**
 * A look at my own microphone and camera before anybody hears or sees me (card APP52). Nothing of it leaves the phone, nothing
 * is asked for or opened before the tap that wants it, and nothing stays open when it is over. Nothing here knows a phone;
 * `TryPhone` is that part.
 */
export interface TryMic { /** How loud it is right now, 0 to 1. */ level(): number; close(): void }
export interface TryCam { /** What the screen needs to draw it. */ at: string; /** It looks at me, so I see a mirror. */ front: boolean; close(): void }
export interface TryPhone {
  allow(): Promise<'yes' | 'no' | 'never'>;
  allowCam(): Promise<'yes' | 'no' | 'never'>;
  mic(): Promise<TryMic>;
  cam(): Promise<TryCam>;
}

/** `refused` / `never`: the phone does not let us (`never`: only its settings can change that). `failed`: it did not open. */
export type TryPart = 'no' | 'coming' | 'yes' | 'refused' | 'never' | 'failed';
export interface TryState {
  mic: TryPart;
  cam: TryPart;
  picture: { at: string; front: boolean } | null;
  /** A voice came through, not only a click. */
  heard: boolean;
}

export interface Tryout {
  get(): TryState;
  subscribe(listener: () => void): () => void;
  /** Opens it, or closes it again. */
  mic(): Promise<void>;
  cam(): Promise<void>;
  /** How loud I am. Whoever draws it asks a few times a second. */
  listen(): number;
  /** The app is out of sight: what is open closes. What the phone is being asked about stays, or its own question would end it. */
  away(): void;
  close(): void;
}

/** From here on it is a voice and not the room around me. */
const VOICE = 0.015;
/** So many looks with a voice make sure. */
const SURE = 4;

const NOTHING: TryState = { mic: 'no', cam: 'no', picture: null, heard: false };

export function createTryout(phone: TryPhone): Tryout {
  let state = NOTHING;
  const listeners = new Set<() => void>();
  const set = (next: Partial<TryState>) => { state = { ...state, ...next }; for (const listener of [...listeners]) listener(); };
  const open: { mic: TryMic | null; cam: TryCam | null } = { mic: null, cam: null };
  /** Each closing makes what is still on its way worthless. */
  const turn = { mic: 0, cam: 0 };
  let voices = 0;

  const end = (what: 'mic' | 'cam') => {
    turn[what]++;
    open[what]?.close();
    open[what] = null;
    if (what === 'mic') { voices = 0; set({ mic: 'no', heard: false }); } else set({ cam: 'no', picture: null });
  };

  async function press(what: 'mic' | 'cam') {
    if (state[what] === 'coming') return;
    if (state[what] === 'yes') return end(what);
    const mine = ++turn[what];
    set({ [what]: 'coming' });
    try {
      const said = await (what === 'mic' ? phone.allow() : phone.allowCam());
      if (mine !== turn[what]) return;
      if (said !== 'yes') return set({ [what]: said === 'no' ? 'refused' : 'never' });
      if (what === 'mic') {
        const mic = await phone.mic();
        if (mine !== turn.mic) return mic.close();
        open.mic = mic;
        set({ mic: 'yes' });
      } else {
        const cam = await phone.cam();
        if (mine !== turn.cam) return cam.close();
        open.cam = cam;
        set({ cam: 'yes', picture: { at: cam.at, front: cam.front } });
      }
    } catch {
      if (mine === turn[what]) set({ [what]: 'failed' });
    }
  }

  return {
    get: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    mic: () => press('mic'),
    cam: () => press('cam'),
    listen() {
      const level = open.mic?.level() ?? 0;
      if (level >= VOICE && ++voices === SURE) set({ heard: true });
      return level;
    },
    away() { for (const what of ['mic', 'cam'] as const) if (state[what] === 'yes') end(what); },
    close() { for (const what of ['mic', 'cam'] as const) end(what); },
  };
}

/** How many of `all` bulbs a voice lights. A quiet voice is far less than half as loud as a strong one for a phone, not for an ear. */
export const bulbsOf = (level: number, all: number): number => (level < VOICE ? 0 : Math.max(1, Math.min(all, Math.round(Math.sqrt(level / 0.3) * all))));
