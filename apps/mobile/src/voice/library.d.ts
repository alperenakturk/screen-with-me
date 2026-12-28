/** Used by the voice library's own logger, which rtc.ts silences; it brings no types along. */
declare module 'debug' {
  namespace debug { type Debugger = ((message: string) => void) & { log(message: string): void } }
  const debug: ((name: string) => debug.Debugger) & { enable(what: string): void };
  export default debug;
}
