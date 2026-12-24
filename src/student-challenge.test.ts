import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { keyExercises, PYTHON_IOC_CHI_ATTACK, PYTHON_STARTER } from './student-challenge';
import { WORDS } from './vigenere/key-challenge';

const kit = resolve('python');
const read = (path: string): string => readFileSync(resolve(kit, path), 'utf8');

// Where python3 is missing or older than the kit asks for, the last test is reported as skipped.
const python = spawnSync('python3', ['-c', 'import sys; sys.exit(0 if sys.version_info >= (3, 11) else 1)'], { encoding: 'utf8' });
const pythonReady = !python.error && python.status === 0;

describe('Challenge panel text', () => {
  it('asks for a prediction without giving the measured rate', () => {
    expect(keyExercises.map(({ id }) => id)).toEqual(['vig-short', 'vig-long', 'vig-one-time']);
    for (const { card, worked } of keyExercises) {
      expect(card!.predict).toMatch(/\?$/);
      expect(card!.predict).not.toMatch(/\d\.\d|%|\b0 of\b/);
      expect(card!.predict).not.toBe(worked!.prediction);
    }
    expect(keyExercises.map(({ worked }) => worked!.prediction.slice(0, 23))).toEqual(['Success rate about 0.94', 'Success rate about 0.54', 'No wins expected. This ']);
  });

  it('gives away no part of the solution before the student opens it', () => {
    for (const { label, description, inputHint, card, python: code } of keyExercises) {
      const shown = [label, description, inputHint, card!.game, card!.budget, card!.predict, code!.starter, code!.apiHint].join(' ');
      expect(shown).not.toMatch(/coincidence|chi-?squared|frequenc|0\.06/i);
    }
  });
});

describe('take-home Python kit', () => {
  it('ships the page’s starter, worked program, word list, helpers and time limit', () => {
    expect(read('starters/recover.py')).toBe(PYTHON_STARTER);
    expect(read('solutions/ioc_chi.py')).toBe(PYTHON_IOC_CHI_ATTACK);
    expect(/^WORDS = "([a-z ]+)"\.split\(\)$/m.exec(read('labkit/game.py'))?.[1]?.split(' ')).toEqual(WORDS);
    expect(read('labkit/helpers.py')).toBe(readFileSync(resolve('node_modules/crypto-lab-hidden-bit/python/labkit/helpers.py'), 'utf8'));
    expect(read('run_game.py')).toContain('TIME_LIMIT = 4.0 ');
  });

  it.skipIf(!pythonReady)('passes its own tests (python3 -m unittest)', () => {
    const run = spawnSync('python3', ['-m', 'unittest', 'discover', '-s', 'tests'], {
      cwd: kit, encoding: 'utf8', timeout: 120_000, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
    });
    expect(run.status, run.stderr.slice(-3000)).toBe(0);
  }, 150_000);
});
