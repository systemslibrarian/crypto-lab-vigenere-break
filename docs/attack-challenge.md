# Attack Challenge: recover the key from ciphertext alone

Worksheet for instructors and students. The challenge is the **Attack Challenge**
section at the end of the live page. It runs in the shared Crypto Lab student
runner (`crypto-lab-hidden-bit`), pinned at a reviewed commit.

## The game

1. Each game generates 300 letters of English-like plaintext and draws a fresh
   random key.
2. Your program receives only the ciphertext, and returns a key.
3. It wins if decrypting with that key gives back the plaintext exactly.

Checking the plaintext rather than the key string means any key with the same
keystream also wins, such as the true key written out twice.

**The plaintext is generated, not quoted.** Words are drawn uniformly from a
fixed list of 278 common English words, with no spaces. Literature bundled with
the page would let a program match the ciphertext against a known text and skip
the statistics this lab teaches. The generated text has an index of coincidence
of about 0.064, against about 0.067 for ordinary English.

| Exercise | Key |
|---|---|
| Short key | 3 to 6 random letters, repeating |
| Long key | 12 to 16 random letters, repeating |
| One-time control | 300 random letters, used once |

## Predictions, worked out before the code

The worked program has two steps:

- **Period:** the smallest length L, up to 20, whose columns have an average index
  of coincidence above 0.06.
- **Shifts:** for each column, the Caesar shift with the lowest chi-squared score
  against English letter frequencies.

I simulated an independent Python version of the same program on the same text
generator, 4000 games per row:

| Exercise | Predicted success | Measured here (400 seeded games) |
|---|---|---|
| Short key, 300 letters | 0.9375 | 0.935 |
| Long key, 300 letters | 0.544 | 0.540 |
| Long key, 400 letters (not an exercise) | 0.82 | — |
| Short key, 200 letters (not an exercise) | 0.85 | — |
| One-time control | 0 | 0 of 60 |

Most short-key failures come from a wrong period. The threshold of 0.06 sits
close to this text's own index of coincidence. That is a good first thing for a
student to improve.

## How the checker is tested

`src/vigenere/key-challenge.test.ts` checks:

- **Encryption.** The cipher computes c_i = p_i + k_(i mod L) mod 26.
- **Key lengths and letters.** Lengths cover exactly the stated ranges, and key
  letters cover the whole alphabet.
- **Freshness.** Plaintexts and keys are new in every game.
- **The success condition.** One wrong key letter loses. A doubled key wins.
  Recovered letters are counted against the plaintext.
- **Failures.** Malformed keys abort the game.
- **Predictions.** The worked program meets the predictions above on seeded games.

`npm run test:student-mutations` applies 9 mutations to the challenger. Each
breaks the success check, not the display, and each must be caught by its named
owning assertion. The evidence is in
`docs/evidence/student-challenge-mutations.json` and in each CI run's artifact.
