#!/usr/bin/env python3
"""Run a Python key-recovery program against Vigenère Break."""

import argparse
import math
import sys
from pathlib import Path

from labkit import helpers
from oracle import create_game


def load_program(path):
    source = Path(path).read_text(encoding="utf-8")
    code = compile(source, str(path), "exec")

    def instantiate():
        namespace = {"__name__": "__student__"}
        namespace.update({name: getattr(helpers, name) for name in helpers.__all__})
        exec(code, namespace)
        recover = namespace.get("recover")
        if not callable(recover):
            raise SystemExit(f"{path}: define def recover(oracle) -> bytes:")
        return recover

    return instantiate


def wilson(successes, trials):
    z = 1.959963984540054
    rate = successes / trials
    scale = 1 + z * z / trials
    center = (rate + z * z / (2 * trials)) / scale
    radius = z * math.sqrt(rate * (1 - rate) / trials + z * z / (4 * trials * trials)) / scale
    return center - radius, center + radius


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("program", help="Python file defining recover(oracle)")
    parser.add_argument("--mode", choices=("short", "long", "one-time"), default="short")
    parser.add_argument("--trials", type=int, default=100)
    args = parser.parse_args(argv)
    if not 1 <= args.trials <= 10_000:
        raise SystemExit("--trials must be between 1 and 10000")
    instantiate = load_program(args.program)
    wins = 0
    for _ in range(args.trials):
        game = create_game(args.mode)
        wins += int(game.finish(instantiate()(game)))
    low, high = wilson(wins, args.trials)
    rate = wins / args.trials
    print(f"{wins}/{args.trials} exact recoveries; success {rate:.4f}; Wilson 95% interval {low:.4f} to {high:.4f}")
    print("Each trial sampled a fresh plaintext and key. Compare this run with the selected mode's derived prediction.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
