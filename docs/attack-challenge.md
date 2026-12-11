# Challenge: recover the key from ciphertext alone

Worksheet for instructors and students. The **Challenge** section at the end of
the live lab runs student-written Python in the shared Crypto Lab runner,
pinned to immutable release `2026.12.10.1` with exact Pyodide `314.0.8`.

## The game

1. Each trial draws a fresh random key and generates 300 letters of English-like
   plaintext by sampling uniformly from a fixed 278-word list and removing spaces.
2. `recover(oracle)` may call `oracle.challenge(None)` once. It receives only a
   dictionary containing the ciphertext string and public letter count.
3. The function returns 1–300 ASCII bytes `A`–`Z`. It succeeds exactly when the
   repeating candidate decrypts all 300 generated letters correctly.

Checking the decrypted plaintext, rather than comparing key strings, accepts
any candidate that produces the same 300-letter keystream. The hidden plaintext,
key, random state and sampled key length never enter the transcript or export.
An invalid call, second query, wrong return type, exception or timeout invalidates
the batch instead of being counted as a loss.

| Exercise | Fresh key per trial | Query limit |
|---|---|---:|
| Short key | 3–6 uniformly sampled letters, repeating | 1 |
| Long key | 12–16 uniformly sampled letters, repeating | 1 |
| One-use control | 300 uniformly sampled letters, used once | 1 |

## Python entry point

```python
def recover(oracle) -> bytes:
    challenge = oracle.challenge(None)
    ciphertext = challenge["ciphertext"]
    # Analyze ciphertext and return the candidate A–Z key as ASCII bytes.
    _ = ciphertext
    return b"KEY"
```

The helpers `hex`, `bytes`, `xor`, `blocks`, `concat`, `equal`, and
`complement` are in scope. Python runs in a dedicated Worker. An external
deadline can terminate an infinite loop; a later Run creates a clean worker.
A shared URL contains source code only and never executes imported code.

## Predictions derived before implementation

The known-good program chooses the first candidate length from 1 through 20
whose average column index of coincidence exceeds 0.06, falling back to the
largest average, then chooses the lowest chi-squared Caesar shift per column.
Candidate lengths and their multiples can both preserve language-shaped
columns, so this is a bounded heuristic rather than a uniqueness theorem.
Pommerening's repetition model supports treating candidate divisors as evidence,
Millichap et al. show how search range and text/key lengths affect estimates,
and Stamp et al. supply a language-model extension rather than the algorithm
implemented here.

An independent implementation ran 4,000 trials per repeating-key row:

| Exercise | Predicted success | Seeded native control |
|---|---:|---:|
| Short key, 300 letters | 0.9375 | at least 0.90 over 400 |
| Long key, 300 letters | 0.544 | between 0.48 and 0.61 over 400 |
| One-use control | perfect-secrecy control | 0 of 60 for this program and seed |

The reported metric is exact-recovery successes divided by `N`; the browser and
kit report a two-sided 95% Wilson interval for that success rate. `N` means `N`
independent trials, each with a newly generated plaintext and key. There is no
useful uniform “chance” baseline for exact recovery under this nonuniform text
generator, so the panel does not manufacture a distinguishing advantage. The
unit acceptance bounds are 0.88–0.99 over 400 short-key games and 0.44–0.65 over
400 long-key games. The independent native smoke bounds are deliberately wider:
0.80–1.00 and 0.30–0.75 over 120 games. The browser requires at least 6 short-key
wins in 10 and the observed 0-of-10 one-use control.

The one-use row does not claim that every guess has literal success probability
zero. Perfect secrecy preserves the generated plaintext prior: the best prior
guess has a nonzero, astronomically small exact-recovery probability. The
finite 0-of-60 native result and 0-of-10 browser check are observations about
this worked program, not a universal zero-success theorem.

## Independent controls and checks

`src/vigenere/key-challenge.test.ts` checks encryption, all key-length ranges,
alphabet coverage, freshness, exact recovery, equivalent repeated keys,
query limits, sticky failures, secret-free results, the browser/Python fixture,
and the predicted rate bounds. `python/tests/test_kit.py` independently repeats
the fixture, game contract, failure behavior and seeded predictions.

The browser acceptance suite covers real edits retiring results, no-op events
preserving them, fresh run identifiers on deliberate reruns, duplicate active
submissions, runtime-load failure, student exceptions, wrong return types,
timeout and recovery, source-only share links and the share-size cap. Source
mutations must change the production bundle, fail a named owning assertion and
restore the original hash before acceptance.

## What a sample cannot show

These measurements concern this 300-letter generator, these key-length ranges
and this particular index-of-coincidence/chi-squared program. They do not give a
success rate for every Vigenère solver or natural-language distribution. A
statistical failure is not evidence that a repeating-key cipher is secure, and
a finite control cannot prove perfect secrecy.

## Further reading

- **Origins and the modern classroom convention.** Paolo Bonavoglia, “Trithemius, Bellaso, Vigenère – Origins of the Polyalphabetic Ciphers,” *Linköping Electronic Conference Proceedings*, vol. 171, HistoCrypt 2020, 2020, pp. 46–51. [doi:10.3384/ecp2020171007](https://doi.org/10.3384/ecp2020171007).
- **Historical statistical context.** William F. Friedman, “The Index of Coincidence and Its Applications in Cryptanalysis,” U.S. Government Printing Office, Washington, 1935. [Official NSA copy (no DOI)](https://www.nsa.gov/portals/75/documents/news-features/declassified-documents/friedman-documents/publications/folder_233/41761039080018.pdf).
- **Kasiski repetitions and accidental matches.** Klaus Pommerening, “Kasiski’s Test: Couldn’t the Repetitions be by Accident?,” *Cryptologia*, vol. 30, no. 4, 2006, pp. 346–352. [doi:10.1080/01611190600803819](https://doi.org/10.1080/01611190600803819).
- **Ideal one-use secrecy control.** C. E. Shannon, “Communication Theory of Secrecy Systems*,” *Bell System Technical Journal*, vol. 28, no. 4, 1949, pp. 656–715. [doi:10.1002/j.1538-7305.1949.tb00928.x](https://doi.org/10.1002/j.1538-7305.1949.tb00928.x).
- **A language-model extension.** Mark Stamp, Fabio Di Troia, Miles Stamp and Jasper Huang, “Hidden Markov Models for Vigenère Cryptanalysis,” *Linköping Electronic Conference Proceedings*, vol. 149, HistoCrypt 2018, 2018, pp. 39–46. [Official HistoCrypt source (no DOI)](https://ep.liu.se/en/conference-article.aspx?Article_No=11&issue=149&series=ecp).
- **Modern candidate-length experiments.** Christian Millichap, Yeeka Yau, Alyssa Pate and Morgan Carns, “Modifying twist algorithms for determining the key length of a Vigenère cipher,” *Cryptologia*, vol. 48, no. 6, 2024, pp. 558–573. [doi:10.1080/01611194.2023.2275583](https://doi.org/10.1080/01611194.2023.2275583).
- **Repeating-key and heuristic-search examples.** Bernhard Esslinger, *Learning and Experiencing Cryptography with CrypTool and SageMath*, Artech House, 2024, pp. 53–55 and 85. [Official CrypTool book page (no DOI)](https://www.cryptool.org/en/ctbook/).
