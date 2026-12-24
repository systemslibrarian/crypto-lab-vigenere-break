"""The game of the page's Challenge, for your own computer: same rules, checks and words."""

import secrets
from dataclasses import dataclass, field


KEY_SPECS = {
    "short": (300, 3, 6),
    "long": (300, 12, 16),
    "one-time": (300, 300, 300),
}
WORDS = "the of and to in is that it was for on are as with his they at be this from have or by one had not but what all were when we there can an your which their said if do will each about how up out them then she many some so these would other into has more her two like him see time could no make than first been its who now people my made over did down only way find use may water long little very after words called just where most know get through back much before go good new write our used me man too any day same right look think also around another came come work three must because does part even place well such here take why help put different away again off went old number great tell men say small every found still between name should home big give air line set own under read last never us left end along while might next sound below saw something thought both few those always show large often together asked house world going want school important until form food keep children feet land side without boy once animal life enough took four head above kind began almost live page got earth need far hand high year mother light country father let night picture being study second soon story since white ever paper hard near sentence better best across during today however sure knew try told young sun thing whole hear example heard several change answer room sea against top turned learn point city play toward five himself usually money seen car morning".split()


class GameError(Exception):
    """A broken rule. The game ends as an error: never a win, never a loss."""


@dataclass
class Outcome:
    won: bool
    title: str
    detail: str
    record: dict = field(default_factory=dict)


class Draw:
    def __init__(self, random_bytes=secrets.token_bytes):
        self._random_bytes = random_bytes
        self._buffer = b""
        self._index = 0

    def __call__(self, bound):
        if type(bound) is not int or not 1 <= bound <= 65536:
            raise GameError("Random bound must be a positive integer at most 65536.")
        limit = 65536 - (65536 % bound)
        while True:
            if self._index + 2 > len(self._buffer):
                self._buffer = self._random_bytes(1024)
                if not isinstance(self._buffer, bytes) or len(self._buffer) != 1024:
                    raise GameError("Random source returned an invalid byte string.")
                self._index = 0
            value = self._buffer[self._index] * 256 + self._buffer[self._index + 1]
            self._index += 2
            if value < limit:
                return value % bound


def encrypt_letters(plaintext, key):
    return "".join(chr(65 + (ord(letter) - 65 + ord(key[index % len(key)]) - 65) % 26)
                   for index, letter in enumerate(plaintext))


def sample_instance(mode, random_bytes=secrets.token_bytes):
    if mode not in KEY_SPECS:
        raise GameError("Unknown construction.")
    letters, minimum, maximum = KEY_SPECS[mode]
    draw = Draw(random_bytes)
    plaintext = ""
    while len(plaintext) < letters:
        plaintext += WORDS[draw(len(WORDS))].upper()
    plaintext = plaintext[:letters]
    length = minimum + draw(maximum - minimum + 1)
    key = "".join(chr(65 + draw(26)) for _ in range(length))
    return {"plaintext": plaintext, "key": key, "ciphertext": encrypt_letters(plaintext, key)}


def letters_recovered(instance, candidate):
    recovered = 0
    for index, letter in enumerate(instance["ciphertext"]):
        plain = (ord(letter) - ord(candidate[index % len(candidate)]) + 26) % 26
        recovered += plain == ord(instance["plaintext"][index]) - 65
    return recovered


def _candidate(value, maximum):
    if isinstance(value, (bytes, bytearray, memoryview)):
        value = memoryview(value).tobytes()   # plain bytes, whatever class the program used
        if 1 <= len(value) <= maximum and all(65 <= byte <= 90 for byte in value):
            return value.decode("ascii")
    raise GameError(f"recover(oracle) must return 1 to {maximum} ASCII bytes A-Z.")


class KeyGame:
    """One fresh ciphertext-only recovery game."""

    def __init__(self, mode="short", random_bytes=secrets.token_bytes, instance=None):
        if mode not in KEY_SPECS:
            raise GameError("Unknown construction.")
        self.mode = mode
        self._instance = dict(instance) if instance is not None else sample_instance(mode, random_bytes)
        self._used = 0
        self._closed = False
        self._failure = None

    def _available(self):
        if self._failure is not None:
            raise self._failure
        if self._closed:
            raise GameError("This game is already closed.")

    def _fail(self, cause):
        if self._failure is None:
            self._failure = cause if isinstance(cause, GameError) else GameError(str(cause))
        raise self._failure

    def challenge(self, value):
        try:
            self._available()
            if value is not None:
                raise GameError("Call challenge(None).")
            if self._used:
                raise GameError("This game allows exactly one challenge query.")
            self._used = 1
            return {"ciphertext": self._instance["ciphertext"], "letters": len(self._instance["ciphertext"])}
        except Exception as cause:
            self._fail(cause)

    def finish(self, answer):
        try:
            self._available()
            candidate = _candidate(answer, len(self._instance["ciphertext"]))
            self._closed = True
            letters = len(self._instance["ciphertext"])
            recovered = letters_recovered(self._instance, candidate)
            won = recovered == letters
            return Outcome(
                won=won,
                title="Plaintext recovered exactly" if won else "Not the key",
                detail=f"Your {len(candidate)}-byte candidate decrypts {recovered} of {letters} letters correctly.",
                record={"construction": self.mode, "answerLength": len(candidate), "recovered": recovered, "challenges": self._used},
            )
        except Exception as cause:
            self._fail(cause)
