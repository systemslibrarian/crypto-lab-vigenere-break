def recover(oracle) -> bytes:
    # One call returns a dictionary with the 300-letter ciphertext.
    ciphertext = oracle.challenge(None)["ciphertext"]
    # TODO: work out the key from the ciphertext. It has only the letters A to Z.
    key = "KEY"
    return key.encode("ascii")
