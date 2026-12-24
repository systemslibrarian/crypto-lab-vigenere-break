def recover(oracle) -> bytes:
    challenge = oracle.challenge(None)
    ciphertext = challenge["ciphertext"]
    values = [ord(letter) - 65 for letter in ciphertext]  # A = 0, ..., Z = 25
    # How often each letter A to Z appears in ordinary English.
    english = [
        0.08167, 0.01492, 0.02782, 0.04253, 0.12702, 0.02228, 0.02015,
        0.06094, 0.06966, 0.00153, 0.00772, 0.04025, 0.02406, 0.06749,
        0.07507, 0.01929, 0.00095, 0.05987, 0.06327, 0.09056, 0.02758,
        0.00978, 0.02360, 0.00150, 0.01974, 0.00074,
    ]

    def column(length, offset):
        # The letters that key letter number "offset" encrypts, if the key has this length.
        return values[offset::length]

    def coincidence(part):
        # Index of coincidence: the chance that two letters picked from this column are equal.
        if len(part) < 2:
            return 0.0
        counts = [part.count(value) for value in range(26)]
        return sum(count * (count - 1) for count in counts) / (len(part) * (len(part) - 1))

    # Step 1: find the key length. Take the first length whose columns look like shifted English.
    period = 1
    best_average = -1.0
    for length in range(1, 21):
        average = sum(coincidence(column(length, offset)) for offset in range(length)) / length
        if average > 0.06:
            period = length
            break
        if average > best_average:
            best_average = average
            period = length

    # Step 2: try all 26 shifts for each column and keep the one closest to English (chi-squared).
    key = []
    for offset in range(period):
        part = column(period, offset)
        counts = [part.count(value) for value in range(26)]
        scores = []
        for shift in range(26):
            score = sum(
                (counts[(plain + shift) % 26] - len(part) * english[plain]) ** 2
                / (len(part) * english[plain])
                for plain in range(26)
            )
            scores.append(score)
        key.append(65 + min(range(26), key=scores.__getitem__))
    return bytes(key)
