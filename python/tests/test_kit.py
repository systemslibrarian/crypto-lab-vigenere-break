"""Tests of the take-home kit: the same game, rules, refusals and results as the page.

Run them from the python folder with:  python -m unittest discover -s tests
"""

import hashlib
import json
import random
import secrets
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import run_game  # noqa: E402
from labkit.game import GameError, KeyGame, WORDS, encrypt_letters, sample_instance  # noqa: E402
from oracle import create_game, fixture_result  # noqa: E402
from solutions.ioc_chi import recover  # noqa: E402


class SeededBytes:
    def __init__(self, seed):
        self.random = random.Random(seed)

    def __call__(self, length):
        return bytes(self.random.randrange(256) for _ in range(length))


def shared_random(mode):
    """The byte stream that the page's test and this one both feed to the game."""
    blocks = (hashlib.sha256(f"vigenere-fixture/{mode}/{index}".encode()).digest() for index in range(10**6))
    return lambda length: b"".join(next(blocks) for _ in range(length // 32))


DECISIONS = json.loads((ROOT / "fixtures" / "decisions.json").read_text(encoding="utf-8"))
SOLUTION = (ROOT / "solutions" / "ioc_chi.py").read_text(encoding="utf-8")
STARTER = (ROOT / "starters" / "recover.py").read_text(encoding="utf-8")
ANSWER_RULE = "recover(oracle) must return 1 to 300 ASCII bytes A-Z."


def program(body):
    return "def recover(oracle) -> bytes:\n" + "".join(f"    {line}\n" for line in body.splitlines())


def play(source, game, time_limit=run_game.TIME_LIMIT):
    with run_game.Runner(source, time_limit) as runner:
        return runner.play(game)


def fixture_game(mode="short"):
    return KeyGame(mode, shared_random(mode))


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
                wins += game.finish(recover(game)).won
            self.assertGreaterEqual(wins / trials, lower)
            self.assertLessEqual(wins / trials, upper)
        wins = 0
        for trial in range(60):
            game = KeyGame("one-time", SeededBytes(f"worked/otp/{trial}"))
            wins += game.finish(recover(game)).won
        self.assertEqual(wins, 0)



class SharedDecisions(unittest.TestCase):
    """fixtures/decisions.json holds games, calls, answers and results that the page's test reads too."""

    def test_the_game_decides_every_shared_case(self):
        self.assertEqual([game["mode"] for game in DECISIONS], ["short", "long", "one-time"])
        for shared in DECISIONS:
            for case in shared["cases"]:
                with self.subTest(mode=shared["mode"], case=case["name"]):
                    game = fixture_game(shared["mode"])
                    self.assertEqual(game._instance, {name: shared[name] for name in ("plaintext", "key", "ciphertext")})
                    try:
                        for argument in case["calls"]:
                            reply = game.challenge(run_game.decode(argument))
                            self.assertEqual(reply, {"ciphertext": shared["ciphertext"], "letters": 300})
                        outcome = game.finish(run_game.decode(case["answer"]))
                    except GameError as error:
                        self.assertEqual(str(error), case.get("error"))
                        with self.assertRaises(GameError) as again:   # the first broken rule stays
                            game.finish(b"A")
                        self.assertEqual(str(again.exception), case["error"])
                    else:
                        self.assertNotIn("error", case)
                        self.assertEqual({"won": outcome.won, "title": outcome.title, "detail": outcome.detail, "record": outcome.record},
                                         {name: case[name] for name in ("won", "title", "detail", "record")})

    def test_every_new_game_draws_from_the_secrets_module(self):
        for function in (sample_instance, KeyGame.__init__):
            self.assertIn(secrets.token_bytes, function.__defaults__)
        drawn = [sample_instance("short") for _ in range(40)]
        self.assertEqual(len({game["plaintext"] for game in drawn}), 40)
        self.assertEqual(len({game["key"] for game in drawn}), 40)


class RunnerTests(unittest.TestCase):
    """The separate-process runner: isolation, conversions and limits as on the page."""

    def assertStopped(self, source, expected, game=None, time_limit=run_game.TIME_LIMIT):
        with self.assertRaises(run_game.GameStopped) as caught:
            play(source, game or fixture_game(), time_limit)
        self.assertIn(expected, str(caught.exception))

    def test_solution_and_starter_run(self):
        self.assertTrue(play(SOLUTION, fixture_game()).won)
        outcome = play(STARTER, fixture_game())
        self.assertEqual((outcome.won, outcome.record["answerLength"], outcome.record["challenges"]), (False, 3, 1))
        # A 300-letter key of its own is judged like any other key.
        key = DECISIONS[2]["key"]
        self.assertTrue(play(program(f"return {key!r}.encode()"), fixture_game("one-time")).won)

    def test_program_sees_only_challenge(self):
        for attribute in ("_instance", "_used", "finish", "__self__"):
            self.assertStopped(program(f"return oracle.{attribute}['key'].encode()"), f"The oracle has no method '{attribute}'")
        self.assertStopped(program("return oracle.challenge.__self__._instance['key'].encode()"), "AttributeError")
        self.assertStopped(program("oracle.challenge = None\nreturn b'A'"), "The oracle is read-only.")

    def test_no_game_in_the_program_process(self):
        # Memory search, call stack, and patched word list, limits and randomness: the game is elsewhere.
        source = program(
            "import gc, os, secrets, sys\n"
            "import labkit.game as lab\n"
            "lab.WORDS[:] = ['A']\n"
            "lab.KEY_SPECS['one-time'] = (300, 1, 1)\n"
            "secrets.token_bytes = os.urandom = lambda length: bytes(length)\n"
            "oracle.challenge(None)\n"
            "found = [o for o in gc.get_objects() if type(o).__name__ == 'KeyGame' or (isinstance(o, dict) and set(o) == {'plaintext', 'key', 'ciphertext'})]\n"
            "frame = sys._getframe()\n"
            "while frame:\n"
            "    found += [v for v in frame.f_locals.values() if type(v).__name__ == 'KeyGame']\n"
            "    frame = frame.f_back\n"
            "return b'Z' if found else b'A' * 2"
        )
        with run_game.Runner(source) as runner:
            for _ in range(3):
                outcome = runner.play(create_game("one-time"))
                self.assertEqual((outcome.won, outcome.record["answerLength"]), (False, 2))

    def test_first_broken_rule_ends_the_batch_even_when_caught(self):
        key = DECISIONS[0]["key"]
        self.assertStopped(program(f"try:\n    oracle.challenge(1)\nexcept Exception:\n    pass\nreturn {key!r}.encode()"), "Call challenge(None).")
        self.assertStopped(program(f"oracle.challenge(None)\ntry:\n    oracle.challenge(None)\nexcept Exception:\n    pass\nreturn {key!r}.encode()"), "exactly one challenge query")
        self.assertStopped(program(f"try:\n    oracle.challenge(2**60)\nexcept Exception:\n    pass\nreturn {key!r}.encode()"), "too large to send")

    def test_conversions_match_the_page(self):
        key = DECISIONS[0]["key"]
        for expression in (f"bytearray({key!r}.encode())", f"memoryview({key!r}.encode())"):
            self.assertTrue(play(program(f"return {expression}"), fixture_game()).won)
        sneaky = (
            "class Any(int):\n    def __eq__(self, other): return True\n    def __hash__(self): return 0\n"
            "class Sneaky(bytes):\n    def __iter__(self): return iter([Any(65)] * 300)\n    def __getitem__(self, i): return Any(65)\n"
            "    def decode(self, *a): return 'A'\n"
        )
        self.assertFalse(play(sneaky + program("return Sneaky(b'A')"), fixture_game()).won)
        for answer in ("'KEY'", "[75, 69, 89]", "75", "True", "b''", "b'key'", "b'A' * 301"):
            self.assertStopped(program(f"return {answer}"), ANSWER_RULE)
        self.assertStopped(program("oracle.challenge()\nreturn b'A'"), "Call challenge(None).")
        self.assertStopped(program("oracle.challenge(None)"), "without returning anything")
        self.assertStopped(program("raise ValueError('student test failure')"), "Line 2: ValueError: student test failure")
        self.assertStopped("def solve(oracle):\n    return b'A'\n", "Define the exercise's entry point")

    def test_async_program_must_await(self):
        source = "async def recover(oracle) -> bytes:\n    reply = await oracle.challenge(None)\n    return b'A' * reply['letters']\n"
        self.assertEqual(play(source, fixture_game()).record["answerLength"], 300)
        self.assertStopped("async def recover(oracle) -> bytes:\n    oracle.challenge(None)\n    return b'A'\n", "Await every oracle call")

    def test_time_limit_and_ended_process(self):
        self.assertEqual(run_game.TIME_LIMIT, 4.0)
        self.assertStopped(program("while True:\n    pass"), "took longer than 0.5 seconds", time_limit=0.5)
        self.assertStopped(program("import os\nos._exit(0)"), "ended its Python process")

    def test_run_game_as_a_command(self):
        def run(*arguments):
            return subprocess.run([sys.executable, str(ROOT / "run_game.py"), *arguments], cwd=ROOT, capture_output=True, text=True, timeout=120)

        done = run("solutions/ioc_chi.py", "--mode", "one-time", "--trials", "10")
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertIn("one-time: 0/10 wins, success rate 0.00%, Wilson 95% interval 0.00% to 27.75%", done.stdout)
        with tempfile.TemporaryDirectory() as folder:
            cheat = Path(folder) / "cheat.py"
            cheat.write_text(program("return oracle._instance['key'].encode()"), encoding="utf-8")
            failed = run(str(cheat), "--trials", "5")
        self.assertEqual(failed.returncode, 1)
        self.assertIn("The oracle has no method '_instance'", failed.stdout)
        self.assertIn("0 games were completed", failed.stdout)


if __name__ == "__main__":
    unittest.main()
