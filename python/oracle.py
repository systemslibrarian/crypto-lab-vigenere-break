"""Makes the games of this kit, and replays the shared test fixtures.

run_game.py calls create_game in its own process. Your program never gets the
game object: its `oracle` can only ask for the ciphertext.
"""

from labkit.game import KEY_SPECS, KeyGame, encrypt_letters, letters_recovered  # noqa: F401


def create_game(mode="short", random_bytes=None):
    """Create one fresh private key-recovery game."""
    return KeyGame(mode) if random_bytes is None else KeyGame(mode, random_bytes)


def fixture_result(case):
    """Run one shared fixture through the native oracle."""
    instance = {"plaintext": case["plaintext"], "key": case["key"], "ciphertext": case["challenge"]["ciphertext"]}
    if encrypt_letters(instance["plaintext"], instance["key"]) != instance["ciphertext"]:
        raise AssertionError("fixture ciphertext does not match the independent native cipher")
    game = KeyGame(case["mode"], instance=instance)
    response = game.challenge(case["challenge"]["input"])
    answer = bytes.fromhex(case["candidate_hex"])
    return response, letters_recovered(instance, answer.decode("ascii")), game.finish(answer).won
