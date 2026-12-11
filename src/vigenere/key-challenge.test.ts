/**
 * Key-recovery challenger. Success rates are the predictions an independent
 * Python version of the worked program produced before this code existed.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createKeyChallenge, encryptLetters, KEY_SPECS, lettersRecovered, makeDraw, sampleInstance, WORDS, type KeyMode } from './key-challenge';
import { seededBytes } from './test-platform';
import { IOC_CHI_ATTACK } from '../student-challenge';

type Program = (oracle: { challenge: (x: unknown) => Promise<unknown> }) => Promise<Uint8Array>;
const compile = (source: string): Program => new Function(`return (${source});`)() as Program;
type Record = { recovered: number; answerLength: number; challenges: number };
const keyBytes = (key: string): Uint8Array => Uint8Array.from(key, (letter) => letter.charCodeAt(0));

async function play(mode: KeyMode, seed: string, program: Program) {
  const game = await createKeyChallenge(mode, { randomBytes: seededBytes(seed) });
  const outcome = await game.finish(game.parseResult(await program(game.oracles as never)));
  return { outcome, record: outcome.record as Record };
}
async function rate(mode: KeyMode, source: string, games: number, seed: string): Promise<number> {
  const program = compile(source);
  let wins = 0;
  for (let g = 0; g < games; g++) wins += Number((await play(mode, `${seed}/${g}`, program)).outcome.won);
  return wins / games;
}

describe('key-recovery game mechanics', () => {
  it('reproduces the shared browser/Python oracle fixtures', () => {
    const cases = JSON.parse(readFileSync('python/fixtures/vectors.json', 'utf8')) as {
      name: string;
      plaintext: string;
      key: string;
      challenge: { ciphertext: string; letters: number };
      candidate_hex: string;
      recovered: number;
    }[];
    for (const fixture of cases) {
      expect(encryptLetters(fixture.plaintext, fixture.key), fixture.name).toBe(fixture.challenge.ciphertext);
      expect(fixture.challenge.ciphertext).toHaveLength(fixture.challenge.letters);
      const candidate = Uint8Array.from(Buffer.from(fixture.candidate_hex, 'hex'));
      const candidateText = String.fromCharCode(...candidate);
      expect(lettersRecovered({ plaintext: fixture.plaintext, key: fixture.key, ciphertext: fixture.challenge.ciphertext }, candidateText), fixture.name).toBe(fixture.recovered);
    }
  });

  it('encrypts c_i = p_i + k_(i mod L) mod 26 over 300 generated letters', () => {
    const inst = sampleInstance('short', makeDraw({ randomBytes: seededBytes('mech') }));
    expect(inst.plaintext).toMatch(/^[A-Z]{300}$/);
    expect(inst.key.length).toBeGreaterThanOrEqual(3);
    expect(inst.key.length).toBeLessThanOrEqual(6);
    for (let i = 0; i < 300; i++) {
      const expected = (inst.plaintext.charCodeAt(i) - 65 + inst.key.charCodeAt(i % inst.key.length) - 65) % 26;
      expect(inst.ciphertext.charCodeAt(i) - 65).toBe(expected);
    }
  });

  it('draws key lengths across each exercise’s whole range, and only within it', () => {
    // Written from the exercise descriptions, not read from KEY_SPECS.
    const expected = { short: [3, 4, 5, 6], long: [12, 13, 14, 15, 16], 'one-time': [300] } as const;
    for (const mode of ['short', 'long', 'one-time'] as const) {
      const lengths = new Set<number>();
      for (let g = 0; g < 200; g++) lengths.add(sampleInstance(mode, makeDraw({ randomBytes: seededBytes(`len-${mode}-${g}`) })).key.length);
      expect([...lengths].sort((a, b) => a - b)).toEqual([...expected[mode]]);
      expect(KEY_SPECS[mode].letters).toBe(300);
    }
  });

  it('key letters are drawn from the whole alphabet', () => {
    const letters = new Set<string>();
    for (let g = 0; g < 40; g++) for (const ch of sampleInstance('long', makeDraw({ randomBytes: seededBytes(`alpha-${g}`) })).key) letters.add(ch);
    expect(letters.size).toBe(26);
  });

  it('plaintexts and keys are fresh in every game, and plaintext is built from the word list', () => {
    const texts = new Set<string>(), keys = new Set<string>();
    for (let g = 0; g < 30; g++) {
      const inst = sampleInstance('short', makeDraw({ randomBytes: seededBytes(`fresh-${g}`) }));
      texts.add(inst.plaintext); keys.add(inst.key);
    }
    expect(texts.size).toBe(30);
    expect(keys.size).toBe(30);
    expect(WORDS).toHaveLength(278);
  });

  it('wins only when the key decrypts every letter: one wrong key letter loses', async () => {
    const key = sampleInstance('short', makeDraw({ randomBytes: seededBytes('exact') })).key;
    expect((await play('short', 'exact', async () => keyBytes(key))).outcome.won).toBe(true);
    const wrong = key.slice(0, -1) + String.fromCharCode(65 + ((key.charCodeAt(key.length - 1) - 65 + 1) % 26));
    const near = await play('short', 'exact', async () => keyBytes(wrong));
    expect(near.outcome.won).toBe(false);
    expect(near.record.recovered).toBeLessThan(300);
    expect(near.record.recovered).toBeGreaterThanOrEqual(200); // a 3-letter key loses a third
  });

  it('accepts any key with the same keystream, such as the key written twice', async () => {
    const key = sampleInstance('short', makeDraw({ randomBytes: seededBytes('twice') })).key;
    expect((await play('short', 'twice', async () => keyBytes(key + key))).outcome.won).toBe(true);
  });

  it('counts recovered letters against the plaintext, not the ciphertext', () => {
    const inst = { plaintext: 'ABC', key: 'B', ciphertext: 'BCD' };
    expect(lettersRecovered(inst, 'B')).toBe(3);
    expect(lettersRecovered(inst, 'A')).toBe(0);
  });

  it('rejects malformed keys and the failure is fatal', async () => {
    for (const bad of [new Uint8Array(), keyBytes('abc'), keyBytes('AB1'), 7, null, keyBytes('A'.repeat(301))]) {
      const game = await createKeyChallenge('short');
      expect(() => game.parseResult(bad)).toThrow(TypeError);
      await expect(game.oracles.challenge(null)).rejects.toThrow(TypeError);
    }
  });

  it('allows exactly one awaited challenge query and keeps failures sticky', async () => {
    const game = await createKeyChallenge('short');
    await game.oracles.challenge(null);
    await expect(game.oracles.challenge(null)).rejects.toThrow('exactly one');
    expect(() => game.parseResult(keyBytes('A'))).toThrow('exactly one');
  });

  it('does not place the hidden key or plaintext in exported result fields', async () => {
    const result = await play('short', 'private-result', async () => keyBytes('A'));
    const serialized = JSON.stringify({ detail: result.outcome.detail, record: result.outcome.record });
    expect(serialized).not.toContain('plaintext');
    expect(serialized).not.toContain('"key"');
    expect(result.record).toMatchObject({ challenges: 0, answerLength: 1 });
  });
});

describe('the worked program meets the predictions', () => {
  it('short keys: success about 0.94', async () => {
    // Python: 0.9375 over 4000 games. 400 seeded games, sd 0.012.
    const s = await rate('short', IOC_CHI_ATTACK, 400, 'short');
    expect(s).toBeGreaterThan(0.88);
    expect(s).toBeLessThan(0.99);
  }, 120_000);

  it('long keys: success about 0.54', async () => {
    // Python: 0.544 over 4000 games. 400 seeded games, sd 0.025.
    const s = await rate('long', IOC_CHI_ATTACK, 400, 'long');
    expect(s).toBeGreaterThan(0.44);
    expect(s).toBeLessThan(0.65);
  }, 120_000);

  it('one-time key: the program never succeeds', async () => {
    expect(await rate('one-time', IOC_CHI_ATTACK, 60, 'otp')).toBe(0);
  }, 120_000);
});
