import { mountStudentWorkspace, type StudentExercise } from 'crypto-lab-hidden-bit/experiments';
import 'crypto-lab-hidden-bit/experiments/style.css';
import { HINTS } from './challenge-hints';
import { createKeyChallenge, type KeyMode } from './vigenere/key-challenge';

/** The Challenge card's reading notes and links. Each source is listed for the Challenge in
 * src/reading.json too; src/reading.test.ts checks the citations against it. */
const CHALLENGE_READING_NOTES: readonly string[] = [
  'Read: Klaus Pommerening, “Kasiski’s Test: Couldn’t the Repetitions be by Accident?,” Cryptologia, vol. 30, no. 4, 2006, pp. 346–352. It explains when repeated pieces of ciphertext come from the repeated key and when they are only chance, so a likely key length is evidence, not proof.',
  'Read: C. E. Shannon, “Communication Theory of Secrecy Systems*,” Bell System Technical Journal, vol. 28, no. 4, 1949, pp. 656–715. Section ten is about perfect secrecy, the idea behind the one-use key: the ciphertext teaches an attacker nothing new about the text. A lucky guess is still possible.',
  'Read: Mark Stamp, Fabio Di Troia, Miles Stamp and Jasper Huang, “Hidden Markov Models for Vigenère Cryptanalysis,” Linköping Electronic Conference Proceedings, vol. 149, HistoCrypt 2018, 2018, pp. 39–46. The paper attacks the cipher with a richer language model, a hidden Markov model. The worked program here is simpler, and the rates on this page belong only to that program.',
  'Read: Christian Millichap, Yeeka Yau, Alyssa Pate and Morgan Carns, “Modifying twist algorithms for determining the key length of a Vigenère cipher,” Cryptologia, vol. 48, no. 6, 2024, pp. 558–573. It shows that the lengths you try, the text length and the key length all change how well a program can estimate the key length.',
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
    values = [ord(letter) - 65 for letter in ciphertext]  # A = 0, ..., Z = 25
    # How often each letter A to Z appears in ordinary English.
    english = [
        0.08167, 0.01492, 0.02782, 0.04253, 0.12702, 0.02228, 0.02015,
        0.06094, 0.06966, 0.00153, 0.00772, 0.04025, 0.02406, 0.06749,
        0.07507, 0.01929, 0.00095, 0.05987, 0.06327, 0.09056, 0.02758,
        0.00978, 0.02360, 0.00150, 0.01974, 0.00074,
    ]

    def column(length, offset):
        # The letters that key letter number "offset" encrypts, if the key has this length.
        return values[offset::length]

    def coincidence(part):
        # Index of coincidence: the chance that two letters picked from this column are equal.
        if len(part) < 2:
            return 0.0
        counts = [part.count(value) for value in range(26)]
        return sum(count * (count - 1) for count in counts) / (len(part) * (len(part) - 1))

    # Step 1: find the key length. Take the first length whose columns look like shifted English.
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

    # Step 2: try all 26 shifts for each column and keep the one closest to English (chi-squared).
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
    # One call returns a dictionary with the 300-letter ciphertext.
    ciphertext = oracle.challenge(None)["ciphertext"]
    # TODO: work out the key from the ciphertext. It has only the letters A to Z.
    key = "KEY"
    return key.encode("ascii")
`;

const apiHint = 'async function recover(oracle) returns ASCII key bytes. await oracle.challenge(null) returns { ciphertext, letters } once.';
const pythonApiHint = 'Write def recover(oracle) -> bytes and return the key as 1 to 300 ASCII capital letters, such as b"KEY". Call oracle.challenge(None) once: it returns {"ciphertext": str, "letters": int}.';

function exercise(
  id: keyof typeof HINTS,
  mode: KeyMode,
  label: string,
  description: string,
  question: string,
  prediction: string,
  explanation: string,
): StudentExercise<Uint8Array> {
  return {
    id,
    label,
    description,
    inputHint: 'The 300 letters are common English words, picked at random from a fixed list of 278 words and written in capitals without spaces. Your program gets only the ciphertext.',
    apiHint,
    metric: {
      kind: 'recovery',
      explanation: 'Success rate: the share of games in which your key decrypts all 300 letters correctly. Every game has a new text and a new key. The Wilson interval shows how far this rate can move by chance with this many games.',
    },
    card: {
      construction: label,
      game: 'You get one ciphertext of 300 letters and return a key. The page repeats your key along the ciphertext, and every letter must decrypt correctly.',
      budget: 'One call to oracle.challenge(None) in each game. A second call ends the game with an error.',
      predict: question,
      notes: [...CHALLENGE_READING_NOTES],
      links: [...CHALLENGE_READING_LINKS],
    },
    starter,
    python: { starter: PYTHON_STARTER, apiHint: pythonApiHint },
    worked: {
      source: IOC_CHI_ATTACK,
      pythonSource: PYTHON_IOC_CHI_ATTACK,
      title: 'Find the key length with the index of coincidence, then each shift with chi-squared',
      prediction,
      explanation,
    },
    hints: HINTS[id],
    createGame: () => createKeyChallenge(mode),
  };
}

export const keyExercises: readonly StudentExercise<Uint8Array>[] = [
  exercise(
    'vig-short',
    'short',
    'Short key: 3 to 6 letters',
    'Each game draws a new random key of 3 to 6 letters and repeats it along the text. Every key letter shifts many text letters by the same amount.',
    'How many of the 300 letters does one key letter encrypt when the key has 3 letters, and when it has 6? In what share of games do you expect your program to find the whole key?',
    'Success rate about 0.94 (94%). A separate simulation of 4,000 games gave 0.9375.',
    'A column is the group of letters that one key letter encrypts. If the program tries the right key length, every column is English shifted by one amount, so a few letters are much more common than the others. The index of coincidence measures this. The program tries the lengths 1 to 20 and takes the first one whose average index is above 0.06. A multiple of the right length works too. Then it tries all 26 shifts for each column and keeps the one whose letter counts are closest to English; chi-squared is the measure of that distance.',
  ),
  exercise(
    'vig-long',
    'long',
    'Long key: 12 to 16 letters',
    'The same game with a new random key of 12 to 16 letters. Every key letter now shifts far fewer text letters, so there is less to count.',
    'How many letters does one key letter encrypt now? Do you expect the same program to win more often, less often or about as often as with short keys?',
    'Success rate about 0.54 (54%). A separate simulation of 4,000 games gave 0.544.',
    'The program is the same, but each column now has only 18 to 25 letters. Counts of so few letters change a lot by chance, so in almost half of the games the program takes a wrong key length or gets at least one shift wrong. This rate belongs to this program only: a program that uses its evidence better can win more often.',
  ),
  exercise(
    'vig-one-time',
    'one-time',
    'Control: a 300-letter one-use key',
    'The key has 300 random letters, as many as the text, and is used for this one text only. No part of the key is used twice.',
    'What can a program still count in this ciphertext, and does it say anything about the key? What success rate do you expect?',
    'No wins expected. This program won 0 of 60 games in the unit test and 0 of 10 in the browser test.',
    'Every possible 300-letter text fits some key, and every key is equally likely. So the ciphertext teaches an attacker nothing new about the text. This is perfect secrecy. The program has no repeated key to use, and any pattern it finds is chance. A lucky guess of the text is still possible, but its chance is far too small to see here. Winning no game in a sample does not prove secrecy; the argument above does.',
  ),
];

export function mountKeyChallenge(parent: HTMLElement): void {
  const panel = parent.querySelector<HTMLElement>('#challenge');
  if (!panel) throw new Error('The Challenge section is missing.');
  mountStudentWorkspace(panel, {
    exercises: keyExercises,
    kind: 'Recover',
    level: 'Beginner',
    goal: 'Write a Python program that finds the key of a Vigenère ciphertext. Then measure how often it succeeds with short keys, long keys and a key that is used only once.',
    heading: 'Challenge',
    kicker: 'STUDENT-WRITTEN PYTHON',
    intro: 'The break workbench above finds a key step by step. Here you write that break yourself. In each game your program gets one new ciphertext and nothing else; the page keeps the text and the key secret. A key that repeats gives your program something to count. The three exercises show what happens when there is less and less of it.',
    rules: 'Each game makes a new 300-letter text and a new random key. Your program may call oracle.challenge(None) once and must return a key of 1 to 300 capital letters A to Z, as bytes. You win only if your key, repeated along the ciphertext, decrypts all 300 letters correctly; the key written twice is fine too. A second call, a wrong argument, a wrong answer type or length, an exception, or more than 4 seconds in one game stops the whole batch with an error, and that game is not counted as a loss.',
    runtimeHint: 'Each game runs your program again from the start, with a new text and a new key. Python runs in a separate worker. If one game runs longer than 4 seconds, the worker is stopped, and the next run starts a new one.',
    traceHint: 'After a game, the page shows the first 60 letters of the ciphertext, the length of your key and how many letters it decrypted correctly. It never shows the text or the key.',
    languages: ['python'],
    classroom: {
      title: 'A classroom experiment',
      steps: [
        'Before you run anything, write down the success rate you expect for each of the three exercises.',
        'Write a program for short keys, run at least 50 games and compare the rate with your prediction.',
        'Run the same program on long keys. Explain the difference: how many letters does one key letter encrypt in each case?',
        'Change one thing, such as how your program picks the key length. Run again and compare the two Wilson intervals.',
        'Run the one-use key. Explain why winning no game in a batch is not a proof of secrecy, and what the proof is.',
      ],
      handIn: 'Your Python program, your predictions, the success rate and Wilson interval for each exercise, and a short explanation of why a repeated key can be found and a one-use key cannot.',
      link: { href: 'https://github.com/systemslibrarian/crypto-lab-vigenere-break/blob/main/docs/attack-challenge.md', label: 'Instructor and student worksheet' },
    },
    defaultTrials: 50,
    maxTrials: 500,
    pythonKit: { href: 'vigenere-break-python-kit.zip', label: 'Download the Python kit' },
    exportFilename: 'vigenere-break-key-recovery-experiment.json',
  });
}
