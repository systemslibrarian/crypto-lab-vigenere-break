/**
 * Student Challenge: every mutation below breaks the CHALLENGER or the
 * CHECKER (never the display), and each must be caught by a named owning
 * assertion in an executed test. Syntax, import and unrelated runtime failures
 * do not count. Adapted from crypto-lab-nonce-collision's runner of the same
 * name; the restored source must pass the same tests it passed before.
 *
 * Writes test-results/student-challenge-mutations.json as evidence.
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const temporary = mkdtempSync(join(tmpdir(), 'vigenere-break-challenge-mutations-'));
const CHALLENGE = "src/vigenere/key-challenge.ts";
const TESTS = ["src/vigenere/key-challenge.test.ts"];
const digest = (text) => createHash('sha256').update(text).digest('hex');
const productionBundle = () => {
  const entries = readdirSync(join(temporary, 'dist/assets')).filter((name) => /^index-[^.]+\.js$/.test(name));
  if (entries.length !== 1) throw new Error(`Expected one index-<hash>.js production entry, found ${entries.join(', ') || 'none'}.`);
  const file = entries[0];
  return { file, sha256: digest(readFileSync(join(temporary, 'dist/assets', file))) };
};
const originals = Object.fromEntries([CHALLENGE].map((file) => [file, readFileSync(join(root, file), 'utf8')]));
const lockedRunner = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')).packages['node_modules/crypto-lab-hidden-bit'];

/** Each mutation names the test title that must fail with an assertion. */
const owners = {
  "near-miss keys accepted": "wins only when the key decrypts every letter: one wrong key letter loses",
  "recovered letters counted against the ciphertext": "counts recovered letters against the plaintext, not the ciphertext",
  "longest key length never drawn": "draws key lengths across each exercise\u2019s whole range, and only within it",
  "long exercise draws short keys": "draws key lengths across each exercise\u2019s whole range, and only within it",
  "one-time control secretly uses a short key": "one-time key: the program never succeeds",
  "plaintext repeats across games": "plaintexts and keys are fresh in every game, and plaintext is built from the word list",
  "key letters from half the alphabet": "key letters are drawn from the whole alphabet",
  "encryption subtracts the key": "encrypts c_i = p_i + k_(i mod L) mod 26 over 300 generated letters",
  "forgotten sticky failure": "rejects malformed keys and the failure is fatal",
  "second query allowed": "allows exactly one awaited challenge query and keeps failures sticky",
  "small letters accepted": "rejects malformed keys and the failure is fatal",
  "301-letter key accepted": "rejects malformed keys and the failure is fatal",
  "oracle hands out the key": "gives the program the ciphertext and its length, and nothing else",
  "weak randomness by default": "draws every text and key from the browser\u2019s secure random source by default",
  "win and loss titles swapped": "decides every shared page and kit case the same way, with the same words",
};

/** [name, [[file, before, after], ...]] — each anchor must occur exactly once. */
const mutations = [
  ["near-miss keys accepted", [[CHALLENGE, "const won = recovered === instance.ciphertext.length;", "const won = recovered > instance.ciphertext.length / 2;"]]],
  ["recovered letters counted against the ciphertext", [[CHALLENGE, "if (p === instance.plaintext.charCodeAt(i) - 65) ok++;", "if (p === instance.ciphertext.charCodeAt(i) - 65) ok++;"]]],
  ["longest key length never drawn", [[CHALLENGE, "const length = spec.minKey + draw(spec.maxKey - spec.minKey + 1);", "const length = spec.minKey + draw(Math.max(1, spec.maxKey - spec.minKey));"]]],
  ["long exercise draws short keys", [[CHALLENGE, "long: { letters: 300, minKey: 12, maxKey: 16 },", "long: { letters: 300, minKey: 3, maxKey: 6 },"]]],
  ["one-time control secretly uses a short key", [[CHALLENGE, "'one-time': { letters: 300, minKey: 300, maxKey: 300 },", "'one-time': { letters: 300, minKey: 3, maxKey: 6 },"]]],
  ["plaintext repeats across games", [[CHALLENGE, "plaintext += WORDS[draw(WORDS.length)].toUpperCase();", "plaintext += WORDS[(draw(WORDS.length), plaintext.length % WORDS.length)].toUpperCase();"]]],
  ["key letters from half the alphabet", [[CHALLENGE, "key += String.fromCharCode(65 + draw(26));", "key += String.fromCharCode(65 + (draw(26) % 13));"]]],
  ["encryption subtracts the key", [[CHALLENGE, "(plaintext.charCodeAt(i) - 65 + key.charCodeAt(i % key.length) - 65) % 26", "(plaintext.charCodeAt(i) - 65 - key.charCodeAt(i % key.length) + 65 + 26) % 26"]]],
  ["forgotten sticky failure", [[CHALLENGE, "if (failure) throw failure;", "if (false) throw failure;"]]],
  ["second query allowed", [[CHALLENGE, "if (used !== 0) throw new RangeError", "if (used > 1) throw new RangeError"]]],
  ["small letters accepted", [[CHALLENGE, "byte < 65 || byte > 90", "byte < 65 || byte > 122"]]],
  ["301-letter key accepted", [[CHALLENGE, "raw.length > instance.ciphertext.length", "raw.length > instance.ciphertext.length + 1"]]],
  ["oracle hands out the key", [[CHALLENGE, "return { ciphertext: instance.ciphertext, letters: instance.ciphertext.length };", "return { ciphertext: instance.ciphertext, letters: instance.ciphertext.length, key: instance.key };"]]],
  ["weak randomness by default", [[CHALLENGE, "crypto.getRandomValues(new Uint8Array(n))", "new Uint8Array(n).map(() => Math.floor(Math.random() * 256))"]]],
  ["win and loss titles swapped", [[CHALLENGE, "title: won ? 'Plaintext recovered exactly' : 'Not the key'", "title: won ? 'Not the key' : 'Plaintext recovered exactly'"]]],
];

const evidence = {
  recordedAt: new Date().toISOString(),
  baselinePassed: 0,
  baselineBuildPassed: false,
  baselineBundle: null,
  validationCommand: 'npm run build',
  sources: Object.fromEntries(Object.entries(originals).map(([file, text]) => [file, digest(text)])),
  testsSha256: Object.fromEntries(TESTS.map((file) => [file, digest(readFileSync(join(root, file), 'utf8'))])),
  runnerSha256: digest(readFileSync(fileURLToPath(import.meta.url), 'utf8')),
  sharedRunner: { resolved: lockedRunner.resolved, integrity: lockedRunner.integrity },
  mutations: [],
  restoredPassed: 0,
  restoredBundle: null,
  restored: false,
  allKilled: false,
};

function requireBuild(label) {
  const result = spawnSync('npm', ['run', 'build'], { cwd: temporary, encoding: 'utf8', timeout: 300_000, maxBuffer: 16 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(`${label} did not typecheck and build: ${result.error ?? result.stdout + result.stderr}`);
}

function runTests() {
  const reportPath = join(temporary, 'mutation-test-report.json');
  rmSync(reportPath, { force: true });
  const result = spawnSync(process.execPath, [join(root, 'node_modules/vitest/vitest.mjs'), 'run', ...TESTS, '--reporter=json', `--outputFile=${reportPath}`, '--maxWorkers=2'], {
    cwd: temporary, encoding: 'utf8', timeout: 600_000, maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  let report;
  try { report = JSON.parse(readFileSync(reportPath, 'utf8')); }
  catch { throw new Error(`Vitest did not return a test report: ${result.stderr}\n${result.stdout.slice(-1500)}`); }
  const failedAssertions = report.testResults.flatMap((file) => file.assertionResults
    .filter((test) => test.status === 'failed')
    .map((test) => ({ name: test.fullName, messages: test.failureMessages })));
  return { code: result.status, report, failedAssertions };
}

const restoreAll = () => { for (const [file, text] of Object.entries(originals)) writeFileSync(join(temporary, file), text); };
const SKIP = new Set(['node_modules', '.git', 'dist', 'test-results', 'playwright-report']);

try {
  cpSync(root, temporary, { recursive: true, filter: (src) => !SKIP.has(src.slice(root.length + 1).split(/[\\/]/)[0]) });
  symlinkSync(join(root, 'node_modules'), join(temporary, 'node_modules'), 'dir');
  requireBuild('Baseline');
  evidence.baselineBuildPassed = true;
  evidence.baselineBundle = productionBundle();
  const baseline = runTests();
  if (baseline.code !== 0 || baseline.report.numPassedTests < 1) throw new Error('Baseline tests must pass before checking mutations.');
  evidence.baselinePassed = baseline.report.numPassedTests;
  console.log(`Baseline: ${baseline.report.numPassedTests} tests passed.`);
  for (const [name, edits] of mutations) {
    restoreAll();
    for (const [file, before, after] of edits) {
      const current = readFileSync(join(temporary, file), 'utf8');
      if (current.split(before).length !== 2) throw new Error(`Mutation anchor must occur exactly once: ${name}`);
      writeFileSync(join(temporary, file), current.replace(before, after));
    }
    requireBuild(`Mutation ${name}`);
    const mutatedBundle = productionBundle();
    if (mutatedBundle.sha256 === evidence.baselineBundle.sha256) throw new Error(`SURVIVED BUILD HASH: ${name}`);
    const result = runTests();
    if (result.code === 0) throw new Error(`SURVIVED: ${name}`);
    const owner = result.failedAssertions.find((test) => test.name.endsWith(owners[name]));
    if (!owner || !owner.messages.some((message) => /AssertionError|promise resolved .*instead of rejecting|expected .* to (throw|be|equal)/s.test(message))) {
      throw new Error(`Mutation ${name} did not fail its named owning assertion (${owners[name]}); failures were: ${result.failedAssertions.map((t) => t.name).join(' | ')}`);
    }
    evidence.mutations.push({
      name,
      owner: owner.name,
      failureMessages: owner.messages.map((m) => m.slice(0, 600)),
      otherFailures: result.failedAssertions.filter((t) => t !== owner).map((t) => t.name),
      typecheckPassed: true,
      buildPassed: true,
      productionBundle: mutatedBundle,
      productionBundleChanged: true,
      mutatedSha256: Object.fromEntries(edits.map(([file]) => [file, digest(readFileSync(join(temporary, file), 'utf8'))])),
      killed: true,
    });
    console.log(`KILLED: ${name} (${owner.name}).`);
  }
  restoreAll();
  requireBuild('Restoration');
  evidence.restoredBundle = productionBundle();
  const restored = runTests();
  evidence.restoredPassed = restored.report.numPassedTests;
  evidence.restored = restored.code === 0 && evidence.restoredPassed === evidence.baselinePassed
    && evidence.restoredBundle.sha256 === evidence.baselineBundle.sha256
    && Object.entries(originals).every(([file, text]) => digest(readFileSync(join(temporary, file), 'utf8')) === digest(text)
      && digest(readFileSync(join(root, file), 'utf8')) === digest(text));
  if (!evidence.restored) throw new Error('The restored tests or original source integrity check failed.');
  evidence.allKilled = evidence.mutations.length === mutations.length;
  console.log(`All ${mutations.length} challenger and checker mutations were detected by executed tests; restored source passes ${evidence.restoredPassed} tests.`);
} finally {
  const serializedEvidence = JSON.stringify(evidence, null, 2) + '\n';
  mkdirSync(join(root, 'test-results'), { recursive: true });
  mkdirSync(join(root, 'docs/evidence'), { recursive: true });
  writeFileSync(join(root, 'test-results/student-challenge-mutations.json'), serializedEvidence);
  writeFileSync(join(root, 'docs/evidence/student-challenge-mutations.json'), serializedEvidence);
  rmSync(temporary, { recursive: true, force: true });
}
