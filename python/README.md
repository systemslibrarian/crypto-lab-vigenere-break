# Vigenère Break Challenge kit

This dependency-free Python 3.11+ kit mirrors the browser’s short-key,
long-key and one-use-key recovery games.

```bash
python run_game.py starters/recover.py --mode short --trials 50
python run_game.py solutions/ioc_chi.py --mode short --trials 100
python run_game.py solutions/ioc_chi.py --mode long --trials 100
python run_game.py solutions/ioc_chi.py --mode one-time --trials 60
python -m unittest discover -s tests
```

Write `def recover(oracle) -> bytes:`. Call `oracle.challenge(None)` exactly
once; it returns a dictionary containing a 300-letter uppercase ciphertext and
its length. Return from 1 through 300 ASCII bytes in `A`–`Z`. A trial succeeds
only when the candidate’s repeating keystream decrypts every plaintext letter.

Every trial draws a fresh generated plaintext and key. The worked index-of-
coincidence and chi-squared solution predicts about 0.94 success for short keys
and 0.54 for long keys. Its checked finite one-use controls are 0/60 and 0/10;
perfect secrecy preserves the generated-text prior, so those observations are
not a theorem that every conceivable guess has probability zero.

The helpers `hex`, `bytes`, `xor`, `blocks`, `concat`, `equal`, `complement`,
and `fill` are in scope (`bytes` is Python’s built-in constructor). The kit
never writes plaintexts, keys, randomness or secret-bearing results to links or
persistent storage.
