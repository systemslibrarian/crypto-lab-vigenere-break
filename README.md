# crypto-lab-vigenere-break

## What It Is

The **Vigenère cipher** is a polyalphabetic substitution cipher: each plaintext letter is shifted by the corresponding letter of a repeating keyword, i.e. `c_i = (p_i + k_(i mod L)) mod 26`. The keyword supplies `L` shift positions. Letters in the keyword can repeat: `MAMA` has four positions, two distinct shifts, and a repeating period of two. Only A–Z and a–z consume a shift in this exhibit, and processed letters appear uppercase in both directions. Other characters pass through unchanged. The workbench saves custom ciphertext and settings in the URL fragment, which may be included when you share the link. It is a **symmetric** scheme: the same short keyword both encrypts and decrypts, and it is **not** secure by modern standards. This demo implements the cipher *and* its classical break — **Kasiski examination**, the **index of coincidence**, and per-column **chi-squared frequency analysis** — to propose a key from ciphertext alone. The workbench verifies a candidate only when both its key and plaintext match a bundled known answer. A long predictable key is not a one-time pad: an OTP needs an independent, uniformly random, secret key of at least the message length, used only once.

## When to Use It

- **Teaching how classical cryptanalysis actually works** — Kasiski spacing, index of coincidence, and frequency analysis are visible end-to-end here, which is why Vigenère is the canonical worked example.
- **Understanding repeated keystreams** — repetition creates the weakness here. Modern ChaCha20 requires a unique nonce for each invocation under a fixed key, as specified in [RFC 8439 §§2.4 and 4](https://www.rfc-editor.org/rfc/rfc8439.html#section-4). A one-time pad requires fresh independent pad material.
- **Puzzles, CTFs, and historical recreation** — Vigenère shows up in beginner crypto challenges and 16th–19th-century historical contexts where this is the right period-accurate tool.
- **Do NOT use it to protect real data.** A short repeating key has no modern security: sufficient ciphertext enables statistical attacks, as this demo illustrates. For confidentiality use an authenticated modern cipher (e.g. AES-GCM or ChaCha20-Poly1305); for the theoretical result with an independent random one-time pad, see the OTP Vault demo.

## Live Demo

**[systemslibrarian.github.io/crypto-lab-vigenere-break](https://systemslibrarian.github.io/crypto-lab-vigenere-break/)**

Encrypt and decrypt text with a keyword (the panel shows the per-letter key alignment and an optional tabula recta), then **attempt to break a ciphertext step by step**. The break workbench walks Kasiski examination → index of coincidence → per-column chi-squared solving → candidate key → decryption, with controls for the **plaintext/keyword input**, **ciphertext input**, **key-length selector**, and **per-column shift override**, plus a guided challenge mode. Every statistic is computed live from the ciphertext. Its English-quality number ranks plausibility; it is not a probability of correctness. A bundled sample's reference key and plaintext are used only to check a candidate after solving, never to select its shifts. Custom ciphertext has no answer key and cannot receive a verified verdict or score. Manual shifts and hints are labeled as user input.

## What Can Go Wrong

- Too little ciphertext defeats the break: Kasiski needs repeated factors and the index of coincidence and per-column chi-squared analysis need enough letters per column to be statistically meaningful.
- A wrong candidate period can mix unrelated key positions, while a multiple of the true period can still leave language-shaped columns. Either case can make a simple first-threshold solver choose plausible-but-wrong shifts.
- Frequency analysis assumes a known plaintext language; text that is not standard English (or a different alphabet entirely) shifts the expected distribution and misleads the solver.
- Sparse columns can make this statistical solver inconclusive without making a ciphertext secure. The bundled long-key sample uses a predictable English phrase shorter than the message, so the key repeats. Key length and non-reuse alone do not imply a one-time pad or perfect secrecy; see the independent random-key conditions in [RFC 4949](https://www.rfc-editor.org/rfc/rfc4949#section-4) and [Shannon (1949)](https://doi.org/10.1002/j.1538-7305.1949.tb00928.x).
- A wrong key can produce an English-like candidate. For example, a long English passage encrypted under `LEMON` can still score about 0.686 on this demo's heuristic when decrypted under `MEMON`; the bundle's answer check prevents that from being called verified. For custom text, compare against independent evidence yourself.
- Reusing the same keyword across many messages multiplies the exposed material and makes recovery easier, the historical reason Vigenère eventually fell.

## Real-World Usage

- This is the modern modular A–Z classroom convention. [Bonavoglia §§3–5](https://ecp.ep.liu.se/index.php/histocrypt/issue/download/18/11#page=57) traces related systems from Bellaso’s keyed reciprocal alphabets to Vigenère’s later tables and autokey material.
- A staple teaching example in cryptography courses precisely because its strengths and its break are both tractable by hand.
- A common beginner-level puzzle in CTFs, escape rooms, and alternate-reality games where period-accurate or lightweight obfuscation is wanted.
- Today strictly obsolete for security: it is studied to motivate key non-reuse, computational hardness, and the move to modern authenticated ciphers.

## How to Run Locally

```bash
git clone https://github.com/systemslibrarian/crypto-lab-vigenere-break
cd crypto-lab-vigenere-break
npm install
npm run dev
```

## Related Demos
- [crypto-lab-dead-sea-cipher](https://systemslibrarian.github.io/crypto-lab-dead-sea-cipher/) — substitution, Vigenère, and Atbash classical ciphers in one place.
- [crypto-lab-enigma-forge](https://systemslibrarian.github.io/crypto-lab-enigma-forge/) — another historical cipher and its mechanized break (the Bombe).
- [crypto-lab-otp-vault](https://systemslibrarian.github.io/crypto-lab-otp-vault/) — independent uniformly random secret pad material, once per message, and the two-time-pad failure.
- [crypto-lab-world-ciphers](https://systemslibrarian.github.io/crypto-lab-world-ciphers/) — modern symmetric block ciphers, the secure successors to classical substitution.

## Exhibits

1. **Cipher · encrypt and decrypt** — apply the modern repeating-key A–Z convention and inspect its alignment.
2. **Break workbench · cryptanalysis** — measure Kasiski spacings, index of coincidence, column scores and a candidate plaintext.
3. **Why Vigenère fails · replay** — connect repeated key positions to the evidence those measurements expose.
4. **Challenge** — write `recover(oracle) -> bytes` in Python and measure exact key-stream recovery across short, long and one-use keys.
5. **Further reading** — connect each exhibit to the reviewed primary and technical sources below.

## Primary Sources

- **Cipher and historical framing.** Paolo Bonavoglia, “Trithemius, Bellaso, Vigenère – Origins of the Polyalphabetic Ciphers,” *Linköping Electronic Conference Proceedings*, vol. 171, HistoCrypt 2020, 2020, pp. 46–51. [doi:10.3384/ecp2020171007](https://doi.org/10.3384/ecp2020171007).
- **Workbench statistical context.** William F. Friedman, “The Index of Coincidence and Its Applications in Cryptanalysis,” U.S. Government Printing Office, Washington, 1935. [Official NSA copy (no DOI)](https://www.nsa.gov/portals/75/documents/news-features/declassified-documents/friedman-documents/publications/folder_233/41761039080018.pdf).
- **Workbench repetition model.** Klaus Pommerening, “Kasiski’s Test: Couldn’t the Repetitions be by Accident?,” *Cryptologia*, vol. 30, no. 4, 2006, pp. 346–352. [doi:10.1080/01611190600803819](https://doi.org/10.1080/01611190600803819).
- **Challenge one-use control.** C. E. Shannon, “Communication Theory of Secrecy Systems*,” *Bell System Technical Journal*, vol. 28, no. 4, 1949, pp. 656–715. [doi:10.1002/j.1538-7305.1949.tb00928.x](https://doi.org/10.1002/j.1538-7305.1949.tb00928.x).
- **Workbench language-model extension.** Mark Stamp, Fabio Di Troia, Miles Stamp and Jasper Huang, “Hidden Markov Models for Vigenère Cryptanalysis,” *Linköping Electronic Conference Proceedings*, vol. 149, HistoCrypt 2018, 2018, pp. 39–46. [Official HistoCrypt source (no DOI)](https://ep.liu.se/en/conference-article.aspx?Article_No=11&issue=149&series=ecp).
- **Candidate-length experiments.** Christian Millichap, Yeeka Yau, Alyssa Pate and Morgan Carns, “Modifying twist algorithms for determining the key length of a Vigenère cipher,” *Cryptologia*, vol. 48, no. 6, 2024, pp. 558–573. [doi:10.1080/01611194.2023.2275583](https://doi.org/10.1080/01611194.2023.2275583).
- **Repeating-key and heuristic-search examples.** Bernhard Esslinger, *Learning and Experiencing Cryptography with CrypTool and SageMath*, Artech House, 2024, pp. 53–55 and 85. [Official CrypTool book page (no DOI)](https://www.cryptool.org/en/ctbook/).
- **Standards context retained from the existing lab.** R. Shirey, [RFC 4949, *Internet Security Glossary, Version 2*](https://www.rfc-editor.org/rfc/rfc4949#section-4) (IETF, August 2007), §4 “one-time pad”; Y. Nir and A. Langley, [RFC 8439, *ChaCha20 and Poly1305 for IETF Protocols*](https://www.rfc-editor.org/rfc/rfc8439.html) (IETF, June 2018).

**Sources reviewed 15 November 2026:** [RFC 4949](https://www.rfc-editor.org/rfc/rfc4949.html) is by R. Shirey (August 2007); its glossary entries, including “one-time pad”, are in §4 “Definitions” — §6 is its normative reference, not a definition. Re-read against this lab's own code on the same date: `tallyFactors` ranks by count descending and breaks ties on the smaller factor, so a proper divisor of the key length **ties** the length on the count and is listed above it only by that tie-break — the page and the Gettysburg sample callout say so, and `src/ui/ui.test.ts` pins the wording to the tally.

---

*Part of the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*

## Challenge

Students write their own Vigenère breaker in Python in the shared Crypto Lab
runner, pinned to immutable release `2026.12.10.1`. Each trial gives it a fresh
300-letter ciphertext of generated English and requires 1–300 ASCII key bytes.
The downloadable `python/` kit mirrors the browser game and contains the oracle,
runner, starter, solution, fixture and native tests.

The worked program (index of coincidence for the period, chi-squared for each
shift) succeeds about 94% of the time with 3- to 6-letter keys and about 54%
with 12- to 16-letter keys. It measured 0/60 in the seeded one-use native
control and 0/10 in the browser control; those finite observations do not make
every prior guess impossible. The game, derivation and mutation evidence are in
[docs/attack-challenge.md](docs/attack-challenge.md).

## Build & Verify

```bash
npm ci
npm test
npm run build
npm run test:a11y
python3 -m unittest discover -s python/tests -v
npm run test:student-mutations
```

The release suite runs 101 colocated Vitest assertions across 12 files, 4
native Python tests, 46 browser tests (claims, accessibility, Challenge and
Further reading), 2 publish-request controls, 6 immutable-pin checks and 9
source mutations with changed/restored production-bundle hashes.
