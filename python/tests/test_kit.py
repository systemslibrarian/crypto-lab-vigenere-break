import json
import random
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from labkit.game import GameError, KeyGame, WORDS, encrypt_letters, sample_instance  # noqa: E402
from oracle import fixture_result  # noqa: E402
from solutions.ioc_chi import recover  # noqa: E402


class SeededBytes:
    def __init__(self, seed):
        self.random = random.Random(seed)

    def __call__(self, length):
        return bytes(self.random.randrange(256) for _ in range(length))


class KitTests(unittest.TestCase):
    def test_shared_browser_python_fixtures(self):
        cases = json.loads((ROOT / "fixtures" / "vectors.json").read_text(encoding="utf-8"))
        for case in cases:
            response, recovered, won = fixture_result(case)
            self.assertEqual(response, {"ciphertext": case["challenge"]["ciphertext"], "letters": case["challenge"]["letters"]})
            self.assertEqual(recovered, case["recovered"])
            self.assertEqual(won, case["won"])

    def test_generator_contract_and_freshness(self):
        texts = set()
        keys = set()
        lengths = {"short": set(), "long": set(), "one-time": set()}
        for mode in lengths:
            for trial in range(200):
                instance = sample_instance(mode, SeededBytes(f"{mode}/{trial}"))
                self.assertEqual(len(instance["plaintext"]), 300)
                self.assertEqual(encrypt_letters(instance["plaintext"], instance["key"]), instance["ciphertext"])
                lengths[mode].add(len(instance["key"]))
                texts.add(instance["plaintext"])
                keys.add(instance["key"])
        self.assertEqual(lengths, {"short": {3, 4, 5, 6}, "long": {12, 13, 14, 15, 16}, "one-time": {300}})
        self.assertEqual(len(WORDS), 278)
        self.assertEqual(len(texts), 600)
        self.assertEqual(len(keys), 600)

    def test_wrong_type_query_limit_and_sticky_failure(self):
        game = KeyGame("short", SeededBytes("limit"))
        game.challenge(None)
        with self.assertRaisesRegex(GameError, "exactly one"):
            game.challenge(None)
        with self.assertRaisesRegex(GameError, "exactly one"):
            game.finish(b"KEY")

        for answer in ("KEY", b"", b"abc", b"A1", b"A" * 301, True):
            invalid = KeyGame("short", SeededBytes(repr(answer)))
            with self.assertRaisesRegex(GameError, "ASCII bytes A-Z"):
                invalid.finish(answer)

    def test_worked_program_matches_bounded_controls(self):
        for mode, trials, lower, upper in (("short", 120, 0.80, 1.0), ("long", 120, 0.30, 0.75)):
            wins = 0
            for trial in range(trials):
                game = KeyGame(mode, SeededBytes(f"worked/{mode}/{trial}"))
                wins += game.finish(recover(game))
            self.assertGreaterEqual(wins / trials, lower)
            self.assertLessEqual(wins / trials, upper)
        wins = 0
        for trial in range(60):
            game = KeyGame("one-time", SeededBytes(f"worked/otp/{trial}"))
            wins += game.finish(recover(game))
        self.assertEqual(wins, 0)


if __name__ == "__main__":
    unittest.main()
