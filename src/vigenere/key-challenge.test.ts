/**
 * Key-recovery challenger. Success rates are the predictions an independent
 * Python version of the worked program produced before this code existed.
 */
import { describe, expect, it } from 'vitest';
import { createKeyChallenge, KEY_SPECS, lettersRecovered, makeDraw, sampleInstance, WORDS, type KeyMode } from './key-challenge';
import { seededBytes } from './test-platform';
import { IOC_CHI_ATTACK } from '../student-challenge';

type Program = (oracle: { challenge: (x: unknown) => Promise<unknown> }) => Promise<string>;
const compile = (source: string): Program => new Function(`return (${source});`)() as Program;
type Record = { key: string; plaintext: string; keyLength: number; recovered: number };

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
    const first = await play('short', 'exact', async () => 'A');
    const key = first.record.key;
    expect((await play('short', 'exact', async () => key)).outcome.won).toBe(true);
    const wrong = key.slice(0, -1) + String.fromCharCode(65 + ((key.charCodeAt(key.length - 1) - 65 + 1) % 26));
    const near = await play('short', 'exact', async () => wrong);
    expect(near.outcome.won).toBe(false);
    expect(near.record.recovered).toBeLessThan(300);
    expect(near.record.recovered).toBeGreaterThanOrEqual(200); // a 3-letter key loses a third
  });

  it('accepts any key with the same keystream, such as the key written twice', async () => {
    const first = await play('short', 'twice', async () => 'A');
    expect((await play('short', 'twice', async () => first.record.key + first.record.key)).outcome.won).toBe(true);
  });

  it('counts recovered letters against the plaintext, not the ciphertext', () => {
    const inst = { plaintext: 'ABC', key: 'B', ciphertext: 'BCD' };
    expect(lettersRecovered(inst, 'B')).toBe(3);
    expect(lettersRecovered(inst, 'A')).toBe(0);
  });

  it('rejects malformed keys and the failure is fatal', async () => {
    for (const bad of ['', 'abc', 'AB1', 7, null, 'A'.repeat(301)]) {
      const game = await createKeyChallenge('short');
      expect(() => game.parseResult(bad)).toThrow(TypeError);
      await expect(game.oracles.challenge(null)).rejects.toThrow(TypeError);
    }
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
