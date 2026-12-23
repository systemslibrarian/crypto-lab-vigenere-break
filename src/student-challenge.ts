import { mountStudentWorkspace, type StudentExercise } from 'crypto-lab-hidden-bit/experiments';
import 'crypto-lab-hidden-bit/experiments/style.css';
import { createKeyChallenge, type KeyMode } from './vigenere/key-challenge';

/** The Challenge card's reading notes and links, as the shared withReadingNotes helper wrote them
 * before the Further reading list moved to src/reading.json (each source is listed there for the
 * Challenge too). */
const CHALLENGE_READING_NOTES: readonly string[] = [
  'Read: Klaus Pommerening, “Kasiski’s Test: Couldn’t the Repetitions be by Accident?,” Cryptologia, vol. 30, no. 4, 2006, pp. 346–352. Candidate periods and their multiples can both create useful columns, so the worked threshold is a bounded heuristic.',
  'Read: C. E. Shannon, “Communication Theory of Secrecy Systems*,” Bell System Technical Journal, vol. 28, no. 4, 1949, pp. 656–715. Section ten supplies the ideal one-use secrecy control; it preserves the plaintext prior rather than making every guess literally impossible.',
  'Read: Mark Stamp, Fabio Di Troia, Miles Stamp and Jasper Huang, “Hidden Markov Models for Vigenère Cryptanalysis,” Linköping Electronic Conference Proceedings, vol. 149, HistoCrypt 2018, 2018, pp. 39–46. The reported rates belong to this exact program and generated-text distribution, not to every Vigenère attack.',
  'Read: Christian Millichap, Yeeka Yau, Alyssa Pate and Morgan Carns, “Modifying twist algorithms for determining the key length of a Vigenère cipher,” Cryptologia, vol. 48, no. 6, 2024, pp. 558–573. The worked search range and first-threshold rule are program choices, not a uniqueness theorem for the recovered period.',
];
const CHALLENGE_READING_LINKS: readonly { readonly href: string; readonly label: string }[] = [
  { href: 'https://doi.org/10.1080/01611190600803819', label: 'Pommerening (Cryptologia 2006), via its DOI' },
  { href: 'https://doi.org/10.1002/j.1538-7305.1949.tb00928.x', label: 'Shannon (1949), via its DOI' },
  { href: 'https://ep.liu.se/en/conference-article.aspx?Article_No=11&issue=149&series=ecp', label: 'Stamp et al. (HistoCrypt 2018), official source (no DOI)' },
  { href: 'https://doi.org/10.1080/01611194.2023.2275583', label: 'Millichap et al. (Cryptologia 2024), via its DOI' },
];

/** Index of coincidence for the period, chi-squared for each shift. */
export const IOC_CHI_ATTACK = `async function recover(oracle) {
  const { ciphertext } = await oracle.challenge(null);
  const c = Array.from(ciphertext, ch => ch.charCodeAt(0) - 65);
  const EN = [8.167,1.492,2.782,4.253,12.702,2.228,2.015,6.094,6.966,0.153,0.772,4.025,2.406,
              6.749,7.507,1.929,0.095,5.987,6.327,9.056,2.758,0.978,2.360,0.150,1.974,0.074].map(x => x / 100);
  const column = (L, j) => c.filter((_, i) => i % L === j);
  const ioc = col => {
    const n = col.length, f = new Array(26).fill(0);
    if (n < 2) return 0;
    for (const v of col) f[v]++;
    return f.reduce((s, x) => s + x * (x - 1), 0) / (n * (n - 1));
  };
  let period = 1, best = -1;
  for (let L = 1; L <= 20; L++) {
    let avg = 0;
    for (let j = 0; j < L; j++) avg += ioc(column(L, j));
    avg /= L;
    if (avg > 0.06) { period = L; break; }
    if (avg > best) { best = avg; period = L; }
  }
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
  return new TextEncoder().encode(key);
}`;

export const PYTHON_IOC_CHI_ATTACK = `def recover(oracle) -> bytes:
    challenge = oracle.challenge(None)
    ciphertext = challenge["ciphertext"]
    values = [ord(letter) - 65 for letter in ciphertext]
    english = [
        0.08167, 0.01492, 0.02782, 0.04253, 0.12702, 0.02228, 0.02015,
        0.06094, 0.06966, 0.00153, 0.00772, 0.04025, 0.02406, 0.06749,
        0.07507, 0.01929, 0.00095, 0.05987, 0.06327, 0.09056, 0.02758,
        0.00978, 0.02360, 0.00150, 0.01974, 0.00074,
    ]

    def column(length, offset):
        return values[offset::length]

    def coincidence(part):
        if len(part) < 2:
            return 0.0
        counts = [part.count(value) for value in range(26)]
        return sum(count * (count - 1) for count in counts) / (len(part) * (len(part) - 1))

    period = 1
    best_average = -1.0
    for length in range(1, 21):
        average = sum(coincidence(column(length, offset)) for offset in range(length)) / length
        if average > 0.06:
            period = length
            break
        if average > best_average:
            best_average = average
            period = length

    key = []
    for offset in range(period):
        part = column(period, offset)
        counts = [part.count(value) for value in range(26)]
        scores = []
        for shift in range(26):
            score = sum(
                (counts[(plain + shift) % 26] - len(part) * english[plain]) ** 2
                / (len(part) * english[plain])
                for plain in range(26)
            )
            scores.append(score)
        key.append(65 + min(range(26), key=scores.__getitem__))
    return bytes(key)
`;

const starter = `async function recover(oracle) {
  const { ciphertext } = await oracle.challenge(null);
  void ciphertext;
  return new Uint8Array([75, 69, 89]);
}`;

export const PYTHON_STARTER = `def recover(oracle) -> bytes:
    # One query returns a dictionary with a 300-letter ciphertext.
    challenge = oracle.challenge(None)
    ciphertext = challenge["ciphertext"]
    # TODO: analyze the ciphertext and return the recovered A–Z key as ASCII bytes.
    _ = ciphertext
    return b"KEY"
`;

const apiHint = 'async function recover(oracle) returns ASCII key bytes. await oracle.challenge(null) returns { ciphertext, letters } once.';
const pythonApiHint = 'def recover(oracle) -> bytes returns 1–300 ASCII bytes A–Z. oracle.challenge(None) returns {"ciphertext": str, "letters": int} exactly once.';

function exercise(
  id: string,
  mode: KeyMode,
  label: string,
  description: string,
  inputHint: string,
  prediction: string,
  explanation: string,
): StudentExercise<Uint8Array> {
  return {
    id,
    label,
    description,
    inputHint,
    apiHint,
    metric: {
      kind: 'recovery',
      explanation: 'Each trial samples a fresh generated plaintext and fresh key; success requires a candidate key that decrypts all 300 letters exactly.',
    },
    card: {
      construction: label,
      game: 'Receive one ciphertext of 300 generated English letters and return an A–Z key whose repeating keystream decrypts every letter exactly.',
      budget: 'Exactly one challenge query is available per trial. The plaintext and key remain private.',
      predict: prediction,
      notes: [...CHALLENGE_READING_NOTES],
      links: [...CHALLENGE_READING_LINKS],
    },
    starter,
    python: { starter: PYTHON_STARTER, apiHint: pythonApiHint },
    worked: {
      source: IOC_CHI_ATTACK,
      pythonSource: PYTHON_IOC_CHI_ATTACK,
      title: 'Index of coincidence for a candidate period, then chi-squared for each shift',
      prediction,
      explanation,
    },
    createGame: () => createKeyChallenge(mode),
  };
}

export const keyExercises: readonly StudentExercise<Uint8Array>[] = [
  exercise(
    'vig-short',
    'short',
    'Short key: 3 to 6 letters',
    'A fresh repeating key has three through six letters. Each column receives enough text for the worked frequency model to be useful.',
    'Each trial generates 300 English-like letters from the fixed 278-word distribution, then encrypts them under a fresh uniformly sampled key. Only the ciphertext is returned.',
    'Worked-program success ≈ 0.94 (independent simulation: 0.9375 across 4,000 games).',
    'Splitting by a useful candidate period creates Caesar-shifted columns. Candidate periods and multiples can preserve language-shaped columns; this program deliberately chooses the first period through twenty whose average index exceeds its fixed threshold.',
  ),
  exercise(
    'vig-long',
    'long',
    'Long key: 12 to 16 letters',
    'The same construction uses a twelve- through sixteen-letter key, leaving fewer observations in each candidate column.',
    'The generator and 300-letter message length are unchanged. Only the fresh key-length range changes. Only the ciphertext is returned.',
    'Worked-program success ≈ 0.54 (independent simulation: 0.544 across 4,000 games).',
    'The attack is unchanged, but each column now has only eighteen through twenty-five observations. More elaborate period estimators and language models may improve it; this finite result does not describe every Vigenère solver.',
  ),
  exercise(
    'vig-one-time',
    'one-time',
    'Control: a 300-letter one-use key',
    'A fresh uniformly random key is as long as the message and used once, so the repeating-column evidence disappears.',
    'The generator and 300-letter message length are unchanged. Only the ciphertext is returned.',
    'This worked program measured 0/60 in the seeded unit control and 0/10 in the browser control; those finite observations are not a universal zero-success theorem.',
    'Every candidate plaintext remains consistent with some pad. The worked statistical program has no repeated columns to exploit, while perfect secrecy preserves rather than erases the nonuniform generated-text prior.',
  ),
];

export function mountKeyChallenge(parent: HTMLElement): void {
  const panel = parent.querySelector<HTMLElement>('#challenge');
  if (!panel) throw new Error('The Challenge section is missing.');
  mountStudentWorkspace(panel, {
    exercises: keyExercises,
    kind: 'Recover',
    level: 'Beginner',
    goal: 'Write a Python ciphertext-only solver and measure how often it recovers the key that decrypts every generated letter.',
    heading: 'Challenge',
    kicker: 'STUDENT-WRITTEN PYTHON',
    intro: 'Turn the statistical break from the workbench into your own solver. Each trial gives you a fresh ciphertext and keeps its generated plaintext and key private. Comparing short, long, and one-use keys shows how repeated columns create evidence and why less evidence is not the same as modern security.',
    rules: 'Each trial generates 300 letters from the fixed 278-word distribution and encrypts them under one fresh key. Your program may request the ciphertext once and must return 1–300 ASCII bytes A–Z. It succeeds only when that candidate decrypts all 300 letters exactly; an invalid call, wrong type, exception or timeout aborts the batch.',
    runtimeHint: 'Each trial gets a fresh Python namespace, plaintext and key. Python runs in a dedicated worker with an external deadline; a timeout terminates that worker, and a later Run starts clean.',
    traceHint: 'The transcript shows only the public ciphertext response and committed candidate length. Plaintext, key bytes and random state are never exported or placed in a share link.',
    languages: ['python'],
    classroom: {
      title: 'A classroom experiment',
      steps: [
        'Predict the worked solver’s short-key success before running it, then compare a measured batch with that prediction.',
        'Use the same program on long keys and explain the change in terms of observations per candidate column.',
        'Change one period or scoring choice, rerun with fresh trials, and record whether the interval moves.',
        'Run the one-use control and explain why finite failure is not a proof that every possible guess has probability zero.',
      ],
      handIn: 'Submit your Python program, predictions, batch history and Wilson intervals, plus a paragraph separating the finite control from the perfect-secrecy theorem.',
      link: { href: 'https://github.com/systemslibrarian/crypto-lab-vigenere-break/blob/main/docs/attack-challenge.md', label: 'Instructor and student worksheet' },
    },
    defaultTrials: 50,
    maxTrials: 500,
    pythonKit: { href: 'vigenere-break-python-kit.zip', label: 'Download the Python kit' },
    exportFilename: 'vigenere-break-key-recovery-experiment.json',
  });
}
