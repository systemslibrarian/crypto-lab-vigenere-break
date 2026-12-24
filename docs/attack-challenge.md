# Challenge: recover the key from ciphertext alone

Worksheet for instructors and students. The **Challenge** section at the end of
the live lab runs student-written Python in the shared Crypto Lab runner,
pinned to immutable release `2026.12.10.1` with exact Pyodide `314.0.8`.

## The game

1. Each game makes a new random key and a new text of 300 letters: common English
   words, picked at random from a fixed list of 278 words and written without spaces.
2. `recover(oracle)` may call `oracle.challenge(None)` once. It returns a
   dictionary with the ciphertext and its length, and nothing else.
3. The function returns 1 to 300 ASCII bytes `A` to `Z`. It wins only when this key,
   repeated along the ciphertext, decrypts all 300 letters correctly.

The check compares the decrypted text, not the key itself, so the key written
twice also wins. The page never shows the text, the key or its length, in the game
record or in the exported file. A wrong call, a second call, a wrong return type or
length, an exception or more than 4 seconds in one game stops the batch with an
error; that game is not counted as a loss.

| Exercise | Fresh key per trial | Query limit |
|---|---|---:|
| Short key | 3–6 uniformly sampled letters, repeating | 1 |
| Long key | 12–16 uniformly sampled letters, repeating | 1 |
| One-use control | 300 uniformly sampled letters, used once | 1 |

## Python entry point

```python
def recover(oracle) -> bytes:
    # One call returns a dictionary with the 300-letter ciphertext.
    ciphertext = oracle.challenge(None)["ciphertext"]
    # TODO: work out the key from the ciphertext. It has only the letters A to Z.
    key = "KEY"
    return key.encode("ascii")
```

The helpers `hex`, `xor`, `blocks`, `concat`, `equal`, `complement` and `fill` are
ready to use. Python runs in a separate worker. When a game passes its time limit,
the worker is stopped, and a later Run starts a new one.
A shared URL contains source code only and never executes imported code.

## Predictions

A column is the group of letters that one key letter encrypts. The worked program
tries the key lengths 1 to 20 and takes the first one whose average column index of
coincidence is above 0.06. If there is none, it takes the length with the largest
average. Then it tries all 26 shifts for each column and keeps the one with the
lowest chi-squared score. A multiple of the right key length also gives columns
that look like shifted English, so this is a rule of thumb, not a proof of the key
length. Pommerening explains when repeated pieces of ciphertext are evidence and
when they are chance, Millichap et al. show how the lengths tried and the text and
key lengths change such estimates, and Stamp et al. use a richer language model
that this program does not have.

A separate program played 4,000 games for each repeating key before the page was
written. It was checked again in December 2026 with a new, independent program and
36,000 games for each row:

| Exercise | Expected success | 4,000 games | 36,000 games | Unit test accepts (400 games) |
|---|---:|---:|---:|---:|
| Short key | about 0.94 | 0.9375 | 0.940 | 0.88 to 0.99 |
| Long key | about 0.54 | 0.544 | 0.548 | 0.44 to 0.65 |
| One-use key | no wins | not run | 0 wins | 0 of 60 games |

The page and the kit report the success rate, wins divided by completed games, with
a two-sided 95% Wilson interval. There is no simple "guessing" rate to compare it
with, because the texts are not all equally likely. The kit's tests use 120 games
and wider limits: 0.80 to 1.00 and 0.30 to 0.75. The browser test asks for at least
6 wins in 10 games with short keys and 0 of 10 with the one-use key.

With the one-use key, every text of 300 letters fits some key, and every key is
equally likely. So the ciphertext teaches an attacker nothing new about the text;
this is perfect secrecy. An attacker can still guess, because some texts are more
likely than others, but the chance of guessing all 300 letters is far too small to
see in any run. Winning no game in a sample does not prove perfect secrecy.

## Independent controls and checks

`src/vigenere/key-challenge.test.ts` checks encryption, all key-length ranges,
alphabet coverage, new secure randomness in every game, exact recovery, the key
written twice, the query limit, that the first broken rule stays, that no secret is
in the result, and the success rates. `python/fixtures/decisions.json` holds three
games with calls, answers and expected results; the page's test and
`python/tests/test_kit.py` both replay it. The kit's tests also try to read the key
from inside the student's program. `src/student-challenge.test.ts` runs the kit's
tests and checks that the page and the kit ship the same starter, worked program,
word list and helpers.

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
