import { mountStudentWorkspace, type StudentExercise } from 'crypto-lab-hidden-bit/experiments';
import 'crypto-lab-hidden-bit/experiments/style.css';
import { createKeyChallenge, type KeyMode } from './vigenere/key-challenge';

/** Index of coincidence for the period, chi-squared for each shift. */
export const IOC_CHI_ATTACK = `async function attack(oracle) {
  const { ciphertext } = await oracle.challenge(null);
  const c = Array.from(ciphertext, ch => ch.charCodeAt(0) - 65);
  // English letter frequencies, A-Z.
  const EN = [8.167,1.492,2.782,4.253,12.702,2.228,2.015,6.094,6.966,0.153,0.772,4.025,2.406,
              6.749,7.507,1.929,0.095,5.987,6.327,9.056,2.758,0.978,2.360,0.150,1.974,0.074].map(x => x / 100);
  const column = (L, j) => c.filter((_, i) => i % L === j);
  const ioc = col => {
    const n = col.length, f = new Array(26).fill(0);
    if (n < 2) return 0;
    for (const v of col) f[v]++;
    return f.reduce((s, x) => s + x * (x - 1), 0) / (n * (n - 1));
  };
  // 1. Period: the smallest L whose columns look like English (IoC > 0.06).
  let period = 1, best = -1;
  for (let L = 1; L <= 20; L++) {
    let avg = 0;
    for (let j = 0; j < L; j++) avg += ioc(column(L, j));
    avg /= L;
    if (avg > 0.06) { period = L; break; }
    if (avg > best) { best = avg; period = L; }
  }
  // 2. Each column is a Caesar shift: pick the shift whose letters fit English best.
  let key = '';
  for (let j = 0; j < period; j++) {
    const col = column(period, j), n = col.length, f = new Array(26).fill(0);
    for (const v of col) f[v]++;
    let bestShift = 0, bestChi = Infinity;
    for (let s = 0; s < 26; s++) {
      let chi = 0;
      for (let v = 0; v < 26; v++) chi += (f[(v + s) % 26] - n * EN[v]) ** 2 / (n * EN[v]);
      if (chi < bestChi) { bestChi = chi; bestShift = s; }
    }
    key += String.fromCharCode(65 + bestShift);
  }
  return key;
}`;

const starter = `async function attack(oracle) {
  // await oracle.challenge(null) → { ciphertext, letters }: capital letters only.
  // Return the key as capital letters. You win if decrypting with your key
  // gives back the plaintext exactly.
  const { ciphertext } = await oracle.challenge(null);
  return 'KEY';   // replace with your own analysis
}`;

const apiHint = 'async function attack(oracle) → the key, as capital letters. await oracle.challenge(null) → { ciphertext, letters }.';

function exercise(id: string, mode: KeyMode, label: string, description: string, worked: StudentExercise<string>['worked']): StudentExercise<string> {
  return {
    id, label, description, apiHint, starter, worked,
    inputHint: 'Each game: 300 letters of generated English (common words, no spaces or punctuation) under a fresh random key. You see only the ciphertext. The plaintext is generated rather than quoted from a book, so matching against a known text will not help.',
    metric: { kind: 'forgery' },
    createGame: () => createKeyChallenge(mode),
  };
}

export const keyExercises: readonly StudentExercise<string>[] = [
  exercise('vig-short', 'short', 'Short key: 3 to 6 letters, 300 letters of ciphertext',
    'A repeating random key of 3 to 6 letters. Each key letter covers 50 to 100 ciphertext letters, enough for frequency analysis to work column by column.',
    {
      source: IOC_CHI_ATTACK,
      title: 'Index of coincidence for the period, chi-squared for each shift',
      prediction: 'Success ≈ 0.94 (simulation: 4000 games of an independent Python version of this program on the same text generator, 0.9375). Most failures are a wrong period: the threshold 0.06 sits close to this text’s own IoC of about 0.064.',
      explanation: 'Splitting the ciphertext by the key period turns one hard cipher into L easy Caesar ciphers. The index of coincidence finds L because only the right split leaves English-shaped columns; chi-squared then picks each shift.',
    }),
  exercise('vig-long', 'long', 'Long key: 12 to 16 letters, same 300 letters',
    'The same cipher with a 12- to 16-letter key. Each column now has only 18 to 25 letters, so every statistic is noisier.',
    {
      source: IOC_CHI_ATTACK,
      title: 'The same program with less evidence per column',
      prediction: 'Success ≈ 0.54 (simulation: 4000 games, 0.544). With 400 letters it would rise to about 0.82, and with 200 letters and a short key it falls to about 0.85.',
      explanation: 'A longer key does not change the attack, only how much evidence each column gets. That is why a long predictable key is still not a one-time pad: give the attacker more ciphertext and the columns fill up again. Improve the program: try Kasiski spacing for the period, or pick each shift by more than chi-squared.',
    }),
  exercise('vig-one-time', 'one-time', 'Control: a key as long as the message, used once',
    'The key is 300 uniformly random letters: a one-time pad over the alphabet. Every column has exactly one letter.',
    {
      source: IOC_CHI_ATTACK,
      title: 'The same program against a one-time pad',
      prediction: 'Success 0. Every plaintext of 300 letters is equally consistent with the ciphertext, so no program can do better than guessing the most likely generated text, a vanishingly small chance.',
      explanation: 'This is the control: the program’s statistics have nothing to work with. Compare with the OTP Vault lab, where the same fact is stated as perfect secrecy.',
    }),
];

export function mountKeyChallenge(parent: HTMLElement): void {
  const panel = document.createElement('section');
  panel.id = 'attack-challenge';
  panel.setAttribute('aria-label', 'Student Attack Challenge');
  parent.append(panel);
  mountStudentWorkspace(panel, {
    exercises: keyExercises,
    heading: 'Attack Challenge: recover the key from ciphertext alone',
    kicker: 'WRITE, PREDICT, TEST',
    intro: 'Write your own Vigenère breaker in JavaScript. Each game hands it a fresh ciphertext; it must return the key. Predict how often it succeeds, then see how the key length changes that.',
    rules: 'Each game draws 300 letters of generated English and a fresh random key. Your program gets only the ciphertext and returns a key. A win means decrypting with your key gives back the plaintext exactly; the shared runner calls this a forgery-style success rate. A malformed key, an exception or a timeout aborts the batch.',
    classroom: {
      title: 'A classroom experiment',
      steps: [
        'Break one ciphertext by hand in the workbench above, then write the same steps as a program.',
        'Predict your program’s success for short keys, run a batch, and compare.',
        'Run the same program on long keys. Explain the drop in terms of letters per column, then try to improve it.',
        'Run it on the one-time control and explain why nothing works.',
      ],
      handIn: 'Submit your program, predictions, exported JSON, batch history and Wilson intervals, and a paragraph on why a long key is still not a one-time pad.',
      link: { href: 'https://github.com/systemslibrarian/crypto-lab-vigenere-break/blob/main/docs/attack-challenge.md', label: 'Instructor and student worksheet' },
    },
    defaultTrials: 50,
    maxTrials: 500,
    exportFilename: 'vigenere-break-key-recovery-experiment.json',
  });
}
