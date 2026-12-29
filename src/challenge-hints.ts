import type { StudentHints } from 'crypto-lab-hidden-bit/experiments';

/**
 * Three hints per Challenge exercise, by exercise id. The shared panel opens them
 * one at a time, above the worked solution, and only when the student asks.
 * `look` only points at something, `idea` names the property, and `outline` gives
 * the method in words. No hint is code.
 */
export const HINTS = {
  'vig-short': {
    look: 'If the key has 4 letters, then letters 1, 5, 9, 13 and so on were all shifted by the same amount. What do the counts of only those letters look like?',
    idea: 'First find the key length, then find each key letter on its own. With the right length, every group is English shifted by one amount, so a few letters are much more common than the rest. With a wrong length, the counts are flatter.',
    outline: 'For each key length from 1 to 20, split the ciphertext into groups and measure how uneven the counts are, for example with the index of coincidence. Take the first length whose groups look like English. Then try all 26 shifts for each group, and keep the shift whose counts are closest to English.',
  },
  'vig-long': {
    look: 'Work out how many letters one key letter encrypts now. Is that enough to count reliably?',
    idea: 'The method for short keys still works, but a group now has only about 20 letters, so its counts are uneven by chance too. Expect to lose many games.',
    outline: 'Start with your program for short keys, and make sure that it tries key lengths up to at least 16. Run a batch and compare it with the short keys. To win more often, do not trust the first length that passes: find the best key for several likely lengths, and keep the one whose decryption looks most like English.',
  },
  'vig-one-time': {
    look: 'How many letters does each key letter encrypt here?',
    idea: 'Every key letter is used only once, so there is no group to count. Every possible 300-letter text fits some key, and every key is equally likely.',
    outline: 'No method does better than a lucky guess here. Run your program for short keys, see that it wins no games, and explain why. The proof is the argument about the keys, not the empty result.',
  },
} as const satisfies Readonly<Record<string, StudentHints>>;
