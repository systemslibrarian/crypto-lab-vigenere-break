import './style.css';
import { el } from './ui/dom';
import { createCipherPanel } from './ui/cipherPanel';
import { createBreakWorkbench } from './ui/breakWorkbench';
import { createExplainer } from './ui/explainer';
import { mountKeyChallenge } from './student-challenge';

const app = document.getElementById('app');
if (!app) throw new Error('#app mount point missing');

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

const reading = el('section', { class: 'card sources-card' }, [
  el('h2', { text: 'Sources & further reading' }),
  el('p', {}, [
    document.createTextNode('For worked Vigenère analysis, see '),
    el('a', { href: 'https://www.cryptool.org/en/ctbook/' , target: '_blank', rel: 'noopener noreferrer', text: 'Bernhard Esslinger, Learning and Experiencing Cryptography with CrypTool and SageMath (2024), chapter 3' }),
    document.createTextNode('. For the precise one-time-pad distinction, see '),
    el('a', { href: 'https://www.rfc-editor.org/rfc/rfc4949#section-4', target: '_blank', rel: 'noopener noreferrer', text: 'IETF RFC 4949, Internet Security Glossary (2007), §4 “one-time pad”' }),
    document.createTextNode(' and '),
    el('a', { href: 'https://onlinelibrary.wiley.com/doi/10.1002/j.1538-7305.1949.tb00928.x', target: '_blank', rel: 'noopener noreferrer', text: 'Claude Shannon, Communication Theory of Secrecy Systems (1949)' }),
    document.createTextNode('. For the historical distinction, see '),
    el('a', { href: 'https://ecp.ep.liu.se/index.php/histocrypt/issue/download/18/11#page=57', target: '_blank', rel: 'noopener noreferrer', text: 'Paolo Bonavoglia, Trithemius, Bellaso, Vigenère, §§3–5' }),
    document.createTextNode('. The displayed English quality is this demo’s ranking heuristic, not a verification or a probability.'),
  ]),
]);

app.append(hero, intro, createCipherPanel(), createBreakWorkbench(), createExplainer(), reading);
mountKeyChallenge(app);
app.append(reading); // keep the sources card last
