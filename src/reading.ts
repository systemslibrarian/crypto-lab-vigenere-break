import {
  renderReadingSection,
  withReadingNotes,
  type ReadingData,
  type StudentExerciseCard,
} from 'crypto-lab-hidden-bit/experiments';

/** Relevant saved-library sections were read before these notes were written.
 * DOI metadata was checked against Crossref on 11 December 2026. */
export const READING_DATA = {
  papers: {
    origins: {
      doi: '10.3384/ecp2020171007',
      cite: 'Paolo Bonavoglia, “Trithemius, Bellaso, Vigenère – Origins of the Polyalphabetic Ciphers,” Linköping Electronic Conference Proceedings, vol. 171, HistoCrypt 2020, 2020, pp. 46–51',
      short: 'Bonavoglia (HistoCrypt 2020)',
      library: 'CM056',
      checkedUtc: '2026-12-11T00:00:00Z',
    },
    friedman: {
      url: 'https://www.nsa.gov/portals/75/documents/news-features/declassified-documents/friedman-documents/publications/folder_233/41761039080018.pdf',
      cite: 'William F. Friedman, “The Index of Coincidence and Its Applications in Cryptanalysis,” U.S. Government Printing Office, Washington, 1935',
      short: 'Friedman (1935 edition)',
      library: 'CM349',
      checkedUtc: '2026-12-11T00:00:00Z',
    },
    kasiski: {
      doi: '10.1080/01611190600803819',
      cite: 'Klaus Pommerening, “Kasiski’s Test: Couldn’t the Repetitions be by Accident?,” Cryptologia, vol. 30, no. 4, 2006, pp. 346–352',
      short: 'Pommerening (Cryptologia 2006)',
      library: 'CL22171',
      checkedUtc: '2026-12-11T00:00:00Z',
    },
    shannon: {
      doi: '10.1002/j.1538-7305.1949.tb00928.x',
      cite: 'C. E. Shannon, “Communication Theory of Secrecy Systems*,” Bell System Technical Journal, vol. 28, no. 4, 1949, pp. 656–715',
      short: 'Shannon (1949)',
      library: 'TP021',
      checkedUtc: '2026-12-11T00:00:00Z',
    },
    hmm: {
      url: 'https://ep.liu.se/en/conference-article.aspx?Article_No=11&issue=149&series=ecp',
      cite: 'Mark Stamp, Fabio Di Troia, Miles Stamp and Jasper Huang, “Hidden Markov Models for Vigenère Cryptanalysis,” Linköping Electronic Conference Proceedings, vol. 149, HistoCrypt 2018, 2018, pp. 39–46',
      short: 'Stamp et al. (HistoCrypt 2018)',
      library: 'CL1886',
      checkedUtc: '2026-12-11T00:00:00Z',
    },
    twist: {
      doi: '10.1080/01611194.2023.2275583',
      cite: 'Christian Millichap, Yeeka Yau, Alyssa Pate and Morgan Carns, “Modifying twist algorithms for determining the key length of a Vigenère cipher,” Cryptologia, vol. 48, no. 6, 2024, pp. 558–573',
      short: 'Millichap et al. (Cryptologia 2024)',
      library: 'ARX-2309.15240v1',
      checkedUtc: '2026-12-11T00:00:00Z',
    },
    cryptool: {
      url: 'https://www.cryptool.org/en/ctbook/',
      cite: 'Bernhard Esslinger, Learning and Experiencing Cryptography with CrypTool and SageMath, Artech House, 2024, pp. 53–55 and 85',
      short: 'Esslinger (2024)',
      library: 'BOOK-Esslinger',
      checkedUtc: '2026-12-11T00:00:00Z',
    },
  },
  exhibits: {
    'vigenere-cipher': [
      { paper: 'origins', why: 'Sections three through five distinguish Bellaso’s keyed tables from Vigenère’s later related material; the lab uses a modern alphabet convention.' },
      { paper: 'cryptool', why: 'Section two gives the repeating-key convention and a separate SageMath example used to check the classroom formula.' },
    ],
    'vigenere-workbench': [
      { paper: 'friedman', why: 'The saved edition supplies historical statistical context; its printed index is not the modern formula plotted by this lab.' },
      { paper: 'kasiski', why: 'The repetition model explains why spacings propose candidate divisors while accidental repeats remain possible.' },
      { paper: 'hmm', why: 'The background motivates language modeling; the paper’s hidden-Markov attack is an extension and does not run in this workbench.' },
      { paper: 'twist', why: 'The definitions and experiments show that search range, text length, key length and candidate multiples affect period estimates.' },
      { paper: 'cryptool', why: 'Chapter three treats heuristic search and cost functions; the displayed English-quality score ranks candidates rather than assigning a probability.' },
    ],
    'vigenere-explainer': [
      { paper: 'origins', why: 'The historical sections show why this modern repeating-key exercise should not be attributed wholesale to a single inventor.' },
      { paper: 'kasiski', why: 'The discussion separates causal repetitions from chance repetitions and supports treating the replay as evidence rather than proof.' },
    ],
    challenge: [
      { paper: 'kasiski', why: 'Candidate periods and their multiples can both create useful columns, so the worked threshold is a bounded heuristic.' },
      { paper: 'shannon', why: 'Section ten supplies the ideal one-use secrecy control; it preserves the plaintext prior rather than making every guess literally impossible.' },
      { paper: 'hmm', why: 'The reported rates belong to this exact program and generated-text distribution, not to every Vigenère attack.' },
      { paper: 'twist', why: 'The worked search range and first-threshold rule are program choices, not a uniqueness theorem for the recovered period.' },
    ],
  },
  labels: {
    'vigenere-cipher': 'Cipher · encrypt and decrypt',
    'vigenere-workbench': 'Break workbench · cryptanalysis',
    'vigenere-explainer': 'Why Vigenère fails · replay',
    challenge: 'Challenge',
  },
} as const satisfies ReadingData;

export function withReading(id: string, card: StudentExerciseCard): StudentExerciseCard {
  return withReadingNotes(READING_DATA, id, card);
}

export function readingSectionMarkup(): string {
  return renderReadingSection(READING_DATA);
}
