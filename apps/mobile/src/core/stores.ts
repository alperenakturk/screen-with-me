/** Where the phone keeps things. The logic above takes these as arguments, so it is tested without a phone. */
export interface SecretStore {
  /** `null` = nothing there. Throws when the key store cannot be read right now: that is not the same. */
  get(): Promise<string | null>;
  set(value: string): Promise<void>;
  remove(): Promise<void>;
}

export interface PlainStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  clear(): void;
}
