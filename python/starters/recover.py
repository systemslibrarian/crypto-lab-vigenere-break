def recover(oracle) -> bytes:
    """Return the recovered A–Z key as ASCII bytes."""
    challenge = oracle.challenge(None)
    ciphertext = challenge["ciphertext"]
    # TODO: analyze the ciphertext and replace this placeholder.
    _ = ciphertext
    return b"KEY"
