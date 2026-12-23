import './style.css';
import { el } from './ui/dom';
import { createCipherPanel } from './ui/cipherPanel';
import { createBreakWorkbench } from './ui/breakWorkbench';
import { createExplainer } from './ui/explainer';
import { mountKeyChallenge } from './student-challenge';

const app = document.getElementById('app');
if (!app) throw new Error('#app mount point missing');
// Read before the workbench starts: it writes its own state into the URL fragment.
const initialHash = location.hash;

// Hero header (fleet standard) — the page's single <h1>, a spec subtitle, a
// one-sentence "what you'll do" description, and a "why it matters" box.
const hero = el('header', { class: 'cl-hero' }, [
  el('div', { class: 'cl-hero-main' }, [
    el('h1', { class: 'cl-hero-title', text: 'Vigenère Break' }),
    el('p', {
      class: 'cl-hero-sub',
      text: 'Polyalphabetic cipher · Kasiski · Index of Coincidence',
    }),
    el('p', {
      class: 'cl-hero-desc',
      text:
        'Encrypt with a repeating key, then break a ciphertext live — Kasiski spacing recovers the key length, the index of coincidence confirms it, and per-column chi-squared frequency analysis pulls out each key letter.',
    }),
  ]),
  el('aside', { class: 'cl-hero-why', 'aria-label': 'Why it matters' }, [
    el('span', { class: 'cl-hero-why-label', text: 'WHY IT MATTERS' }),
    el('p', {
      class: 'cl-hero-why-text',
      text:
        'A short repeating keyword gives different letters different shifts, yet each position in the cycle still follows the same shift. The lesson shows what that repetition reveals.',
    }),
  ]),
]);

// Intro / framing. The standardization pass adds the shared header & footer; this
// is the demo's own lede, not a site header.
const intro = el('section', { class: 'intro' }, [
  el('p', {
    text:
      'Bellaso described keyed polyalphabetic ciphers in the 1550s, and Vigenère presented related systems in 1586. This lesson uses the modern A–Z repeating-key convention commonly called Vigenère. A short repeating keyword makes this classroom cipher vulnerable to statistical analysis.',
  }),
  el('p', {
    html:
      'Encrypt and decrypt below, then <strong>break a real ciphertext step by step</strong>: Kasiski spacing analysis, index of coincidence, and per-column frequency analysis — every number computed live from the text, nothing hardcoded.',
  }),
  el('p', { class: 'what-isnt' }, [
    document.createTextNode(
      "What this isn't: this Vigenère demo uses repeating keywords, not a one-time pad. An OTP requires an independent, uniformly random secret key of at least the message length that is used only once; merely writing a long predictable key does not suffice. An inconclusive statistical attack is not a security guarantee. Not autokey/running-key variants (a noted future extension). Not a general substitution solver. The calculations run in your browser. The workbench saves the custom ciphertext and controls in the URL fragment and restores them on reload. Copying or sharing the URL can include that text."
    ),
  ]),
]);

const challengeCallout = el('p', { class: 'challenge-callout' }, [
  el('a', { href: '#challenge', text: '🎯 Challenge — write your own attack in Python and measure it →' }),
]);

const cipherPanel = createCipherPanel();
cipherPanel.id = 'vigenere-cipher';
const workbench = createBreakWorkbench();
workbench.id = 'vigenere-workbench';
const explainer = createExplainer();
explainer.id = 'vigenere-explainer';
const challenge = el('section', { id: 'challenge', 'aria-label': 'Challenge' });

// The exhibit strip (shared layout): one numbered link per exhibit, Challenge
// last. The number is aria-hidden, so each link is named by its title alone.
const exhibits: readonly (readonly [HTMLElement, string])[] = [
  [cipherPanel, 'Cipher · encrypt & decrypt'],
  [workbench, 'Break workbench · cryptanalysis'],
  [explainer, 'Why Vigenère fails · replay'],
  [challenge, 'Challenge'],
];
const stripLinks = exhibits.map(([section, title], i) =>
  el('a', { class: 'exhibit-strip-item', href: `#${section.id}` }, [
    el('span', { class: 'exhibit-strip-num', 'aria-hidden': 'true', text: String(i + 1).padStart(2, '0') }),
    ` ${title}`,
  ]),
);
const strip = el('nav', { class: 'exhibit-strip', 'aria-label': 'Exhibits' }, [
  el('ol', { role: 'list' }, stripLinks.map((link) => el('li', {}, [link]))),
]);

app.append(hero, challengeCallout, strip, intro, cipherPanel, workbench, explainer, challenge);
mountKeyChallenge(app);

// Mark the strip link of the exhibit being read with aria-current (the accent
// underline): the last exhibit whose top has passed a line just under the top bar.
let stripFrame = 0;
const markCurrentExhibit = (): void => {
  stripFrame = 0;
  const line = (document.querySelector('.cl-topbar')?.getBoundingClientRect().bottom ?? 0) + 32;
  let current = -1;
  exhibits.forEach(([section], i) => {
    if (section.getBoundingClientRect().top <= line) current = i;
  });
  stripLinks.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
};
const scheduleStripMark = (): void => {
  if (!stripFrame) stripFrame = requestAnimationFrame(markCurrentExhibit);
};
window.addEventListener('scroll', scheduleStripMark, { passive: true });
window.addEventListener('resize', scheduleStripMark);
markCurrentExhibit();
// A shared link to an exhibit (#vigenere-workbench, ...) still lands on it.
exhibits.find(([section]) => section !== challenge && `#${section.id}` === initialHash)?.[0].scrollIntoView({ block: 'start' });

const redirectLegacyChallengeHash = (): void => {
  if (location.hash !== '#attack-challenge' && location.hash !== '#student-adversary') return;
  history.replaceState(null, '', '#challenge');
  challenge.scrollIntoView({ block: 'start' });
};
redirectLegacyChallengeHash();
window.addEventListener('hashchange', redirectLegacyChallengeHash);
