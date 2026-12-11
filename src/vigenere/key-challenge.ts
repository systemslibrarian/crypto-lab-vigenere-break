/**
 * Key-recovery game for the student Challenge (GAME-SEARCH).
 *
 * Each game draws a fresh English-like plaintext, a fresh random key, and
 * returns only the ciphertext. The program returns a key; it wins when
 * decrypting the ciphertext with that key gives back the plaintext exactly.
 * Checking the plaintext rather than the key string accepts any key that
 * produces the same keystream, which is the honest success condition.
 *
 * Plaintext is generated, not quoted: words drawn uniformly from a fixed list
 * of common English words. Bundled literature would let a program match the
 * ciphertext against a known text and skip the statistics this lab teaches.
 */
import type { StudentGame, StudentQuery } from 'crypto-lab-hidden-bit/experiments';

export type KeyMode = 'short' | 'long' | 'one-time';
export interface KeySpec { readonly letters: number; readonly minKey: number; readonly maxKey: number }
export const KEY_SPECS: Readonly<Record<KeyMode, KeySpec>> = {
  short: { letters: 300, minKey: 3, maxKey: 6 },
  long: { letters: 300, minKey: 12, maxKey: 16 },
  // A key as long as the message, uniform and used once: a one-time pad on letters.
  'one-time': { letters: 300, minKey: 300, maxKey: 300 },
};

export const WORDS: readonly string[] = 'the of and to in is that it was for on are as with his they at be this from have or by one had not but what all were when we there can an your which their said if do will each about how up out them then she many some so these would other into has more her two like him see time could no make than first been its who now people my made over did down only way find use may water long little very after words called just where most know get through back much before go good new write our used me man too any day same right look think also around another came come work three must because does part even place well such here take why help put different away again off went old number great tell men say small every found still between name should home big give air line set own under read last never us left end along while might next sound below saw something thought both few those always show large often together asked house world going want school important until form food keep children feet land side without boy once animal life enough took four head above kind began almost live page got earth need far hand high year mother light country father let night picture being study second soon story since white ever paper hard near sentence better best across during today however sure knew try told young sun thing whole hear example heard several change answer room sea against top turned learn point city play toward five himself usually money seen car morning'.split(' ');

export interface KeyPlatform {
  randomBytes(length: number): Uint8Array;
}
const webPlatform: KeyPlatform = { randomBytes: (n) => crypto.getRandomValues(new Uint8Array(n)) };

/** Uniform integers below a bound (at most 65536), by rejection sampling. */
export function makeDraw(platform: KeyPlatform): (bound: number) => number {
  let buffer: Uint8Array = new Uint8Array(0);
  let index = 0;
  const byte = (): number => {
    if (index >= buffer.length) {
      buffer = platform.randomBytes(1024);
      if (!(buffer instanceof Uint8Array) || buffer.length !== 1024) throw new Error('Random source returned an invalid byte string.');
      index = 0;
    }
    return buffer[index++];
  };
  return (bound) => {
    const limit = 65536 - (65536 % bound);
    for (;;) {
      const v = byte() * 256 + byte();
      if (v < limit) return v % bound;
    }
  };
}

export interface KeyInstance { readonly plaintext: string; readonly key: string; readonly ciphertext: string }

export function encryptLetters(plaintext: string, key: string): string {
  let ciphertext = '';
  for (let i = 0; i < plaintext.length; i++) {
    ciphertext += String.fromCharCode(65 + ((plaintext.charCodeAt(i) - 65 + key.charCodeAt(i % key.length) - 65) % 26));
  }
  return ciphertext;
}

export function sampleInstance(mode: KeyMode, draw: (bound: number) => number): KeyInstance {
  const spec = KEY_SPECS[mode];
  let plaintext = '';
  while (plaintext.length < spec.letters) plaintext += WORDS[draw(WORDS.length)].toUpperCase();
  plaintext = plaintext.slice(0, spec.letters);
  const length = spec.minKey + draw(spec.maxKey - spec.minKey + 1);
  let key = '';
  for (let i = 0; i < length; i++) key += String.fromCharCode(65 + draw(26));
  const ciphertext = encryptLetters(plaintext, key);
  return { plaintext, key, ciphertext };
}

/** Number of plaintext letters a candidate key recovers. */
export function lettersRecovered(instance: KeyInstance, candidate: string): number {
  let ok = 0;
  for (let i = 0; i < instance.ciphertext.length; i++) {
    const p = (instance.ciphertext.charCodeAt(i) - candidate.charCodeAt(i % candidate.length) + 26) % 26;
    if (p === instance.plaintext.charCodeAt(i) - 65) ok++;
  }
  return ok;
}

export async function createKeyChallenge(mode: KeyMode, platform: KeyPlatform = webPlatform): Promise<StudentGame<Uint8Array>> {
  if (!Object.hasOwn(KEY_SPECS, mode)) throw new TypeError('Unknown construction.');
  const instance = sampleInstance(mode, makeDraw(platform));
  const transcript: StudentQuery[] = [];
  let used = 0;
  let pending = 0;
  let closed = false;
  let failure: Error | undefined;
  const fail = (cause: unknown): never => {
    failure ??= cause instanceof Error ? cause : new Error('The oracle failed.');
    throw failure;
  };
  const checkOpen = (): void => {
    if (failure) throw failure;
    if (closed) throw new Error('This game is already closed.');
  };
  const parseResult = (raw: unknown): Uint8Array => {
    checkOpen();
    if (!(raw instanceof Uint8Array) || raw.length < 1 || raw.length > instance.ciphertext.length || raw.some((byte) => byte < 65 || byte > 90)) {
      return fail(new TypeError(`recover(oracle) must return 1 to ${instance.ciphertext.length} ASCII bytes A-Z.`));
    }
    return raw.slice();
  };
  return {
    oracles: Object.freeze({
      challenge: async (raw: unknown) => {
        let began = false;
        try {
          checkOpen();
          if (raw !== null) throw new TypeError('Call challenge(None).');
          if (used !== 0) throw new RangeError('This game allows exactly one challenge query.');
          used += 1;
          pending += 1;
          began = true;
          await Promise.resolve();
          checkOpen();
          transcript.push({ method: 'challenge', input: 'None', output: `${instance.ciphertext.slice(0, 60)}… (${instance.ciphertext.length} letters)` });
          return { ciphertext: instance.ciphertext, letters: instance.ciphertext.length };
        } catch (error) {
          return fail(error);
        } finally {
          if (began) pending -= 1;
        }
      },
    }),
    parseResult,
    finish: (answer: Uint8Array) => {
      const keyBytes = parseResult(answer);
      if (pending !== 0) return fail(new Error('Await the challenge query before returning an answer.'));
      const key = String.fromCharCode(...keyBytes);
      closed = true;
      const recovered = lettersRecovered(instance, key);
      const won = recovered === instance.ciphertext.length;
      return {
        won,
        title: won ? 'Plaintext recovered exactly' : 'Not the key',
        detail: `Your ${key.length}-byte candidate decrypts ${recovered} of ${instance.ciphertext.length} letters correctly.`,
        queries: transcript.map((q) => ({ ...q })),
        record: { construction: mode, answerLength: key.length, recovered, challenges: used },
      };
    },
    dispose: () => { closed = true; },
  };
}
