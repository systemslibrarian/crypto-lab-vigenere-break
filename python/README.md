# Vigenère Break Challenge kit

This kit plays the same three games as the Challenge section of the page, on
your own computer. You need Python 3.11 or newer and nothing else.

```bash
python run_game.py starters/recover.py --mode short --trials 50
python run_game.py solutions/ioc_chi.py --mode short --trials 100
python run_game.py solutions/ioc_chi.py --mode long --trials 100
python run_game.py solutions/ioc_chi.py --mode one-time --trials 60
python -m unittest discover -s tests
```

`--mode` chooses the exercise: `short` (a key of 3 to 6 letters), `long` (12 to
16 letters) or `one-time` (300 letters, used once). `--trials` is the number of
games (default 100).

## The game

Each game makes a new text and a new random key. The text is 300 capital
letters: common English words, picked at random from a fixed list of 278 words
and written without spaces. The text is encrypted with the key, and the key is
repeated along the text when it is shorter.

Write `def recover(oracle) -> bytes:`. Call `oracle.challenge(None)` once. It
returns a dictionary with `ciphertext` (the 300 letters) and `letters` (300).
Return your key as 1 to 300 bytes, each a capital letter `A` to `Z`, for example
`b"KEY"`.

You win a game only when your key, repeated along the ciphertext, decrypts all
300 letters correctly. The key written twice is fine too.

A second call, a wrong argument, an answer of the wrong type or length, an
exception, or more than 4 seconds in one game ends the game with an error. The
first broken rule counts, even when your program catches the error. As on the
page, an error stops the whole batch and is not counted as a loss.

Your program runs in its own Python process, as on the page. It reaches the game
only through `oracle`; the text and the key stay in the process of `run_game.py`.

The page's helpers `hex`, `xor`, `blocks`, `concat`, `equal`, `complement` and
`fill` are ready to use in your program.

## Predict before you run

How many of the 300 letters does one key letter encrypt in each exercise? Use
that to predict how often your program will find the whole key. Then compare
your prediction with the measured rate and its 95% Wilson interval.

The worked program wins about 94% of the games with short keys and about 54%
with long keys. It is not expected to win any game with the one-use key: every
text of 300 letters fits some key, so the ciphertext teaches an attacker nothing
new about the text. Winning no game in a sample is not a proof of that; the
argument is. The rates belong to this program and these generated texts, not to
every way of breaking the cipher.

## What is in the kit

- `starters/recover.py`: the starting program from the page.
- `solutions/ioc_chi.py`: the worked program, with comments.
- `run_game.py`: runs your program in a separate Python process, plays new games
  and prints the success rate.
- `oracle.py` and `labkit/`: the game, the word list and the helpers.
- `fixtures/`: ciphertexts, answers and results that the page's tests and the
  kit's tests both check.
- `tests/test_kit.py`: the kit's own tests.
