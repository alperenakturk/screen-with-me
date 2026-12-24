/** "Delete my Moviemigo data": the order of things, and that it runs once. It goes on when its page is closed meanwhile. */
export interface Deletion {
  busy(): boolean;
  subscribe(listener: () => void): () => void;
  /**
   * `ask`: so many of my rooms could not be reached; go on all the same? `later`: no. `kept`: the phone did not let go of
   * something. `running`: it was asked for a second time.
   */
  start(ask: (failed: number) => Promise<boolean>): Promise<'done' | 'later' | 'kept' | 'running'>;
}

export interface DeletionParts {
  /** Out of the room this phone is in. */
  leave(): void;
  /** Lets go of the rooms I keep; how many could not be reached. */
  reach(): Promise<number>;
  /** Everything on this phone. Throws when something stayed. */
  wipe(): Promise<void>;
}

export function createDeletion({ leave, reach, wipe }: DeletionParts): Deletion {
  let busy = false;
  const listeners = new Set<() => void>();
  const set = (next: boolean) => { busy = next; for (const listener of [...listeners]) listener(); };
  return {
    busy: () => busy,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async start(ask) {
      if (busy) return 'running';
      set(true);
      try {
        leave();
        const failed = await reach();
        if (failed > 0 && !await ask(failed)) return 'later';
        // My rooms take a while to answer; whoever has entered another one since would be written back by it.
        leave();
        try { await wipe(); } catch { return 'kept'; }
        return 'done';
      } finally {
        set(false);
      }
    },
  };
}
