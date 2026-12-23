import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The Further reading list lives in src/reading.json. scripts/reading-sync.mjs writes it into the static
 * section in index.html and into the README; `npm run reading:write` rewrites both from the data.
 *
 * Each entry's label names the exhibits that draw on the source, and its note has one "Exhibit: why"
 * part per exhibit, in the same order.
 */

interface ReadingRecord {
  readonly label: string;
  readonly citation: string;
  readonly doi: string | null;
  readonly officialSource?: string;
  readonly linkLabel?: string;
  readonly noDoiReason?: string;
  readonly catalogId: string | null;
  readonly checkedUtc: string;
  readonly note: string;
}

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const records = JSON.parse(read('./reading.json')) as ReadingRecord[];
const html = read('../index.html');
const readme = read('../README.md');
const worksheet = read('../docs/attack-challenge.md');
const challengeSource = read('./student-challenge.ts');
const sourceText = readdirSync(new URL('./ui/', import.meta.url))
  .filter((name) => name.endsWith('.ts'))
  .map((name) => read(`./ui/${name}`))
  .concat(read('./main.ts'))
  .join('\n');

/** The exhibit names used as labels, and the id of the exhibit section each one names. */
const EXHIBITS: Readonly<Record<string, string>> = {
  'Cipher · encrypt and decrypt': 'vigenere-cipher',
  'Break workbench · cryptanalysis': 'vigenere-workbench',
  'Why Vigenère fails · replay': 'vigenere-explainer',
  Challenge: 'challenge',
};

const OFFICIAL = [
  'https://www.nsa.gov/portals/75/documents/news-features/declassified-documents/friedman-documents/publications/folder_233/41761039080018.pdf',
  'https://ep.liu.se/en/conference-article.aspx?Article_No=11&issue=149&series=ecp',
  'https://www.cryptool.org/en/ctbook/',
];

const urlOf = (record: ReadingRecord): string => (record.doi ? `https://doi.org/${record.doi}` : record.officialSource!);
const escape = (value: string): string =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const START = '<!-- BEGIN GENERATED FURTHER READING -->';
const END = '<!-- END GENERATED FURTHER READING -->';
function between(text: string): string {
  const a = text.indexOf(START);
  const b = text.indexOf(END);
  if (a < 0 || b < a) throw new Error(`markers ${START} … ${END} not found`);
  return text.slice(a + START.length, b);
}

describe('Further reading data', () => {
  it('pins the reviewed catalog records, DOIs and official sources in rendered order', () => {
    expect(records.map(({ catalogId }) => catalogId)).toEqual([
      'CM056',
      'CM349',
      'CL22171',
      'CL24722',
      'TP021',
      'CL1886',
      'ARX-2309.15240v1',
      'CL22751',
      null,
      null,
      'CL18605',
    ]);
    expect(records.map(({ doi }) => doi)).toEqual([
      '10.3384/ecp2020171007',
      null,
      '10.1080/01611190600803819',
      '10.1080/0161-119491882928',
      '10.1002/j.1538-7305.1949.tb00928.x',
      null,
      '10.1080/01611194.2023.2275583',
      '10.1080/01611190802336097',
      null,
      '10.17487/RFC4949',
      '10.17487/RFC8439',
    ]);
    expect(records.flatMap((record) => (record.doi ? [] : [record.officialSource]))).toEqual(OFFICIAL);
    for (const record of records) expect(record.checkedUtc).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const section = between(html);
    let previous = -1;
    for (const record of records) {
      const at = section.indexOf(`href="${escape(urlOf(record))}"`);
      expect(at, record.citation).toBeGreaterThan(previous);
      previous = at;
    }
  });

  it('maps labels to real exhibits with a note for each, and keeps notes free of decimal fractions', () => {
    for (const [name, id] of Object.entries(EXHIBITS)) {
      if (id === 'challenge') expect(sourceText).toContain("{ id: 'challenge'");
      else expect(sourceText, name).toContain(`.id = '${id}'`);
    }
    for (const record of records) {
      let from = 0;
      for (const name of record.label.split(', ')) {
        expect(EXHIBITS[name], `${record.label} names an exhibit`).toBeDefined();
        const at = record.note.indexOf(`${name}: `, from);
        expect(at, `${record.label}: no note for ${name}`).toBeGreaterThanOrEqual(0);
        from = at + 1;
      }
      expect(record.note).not.toMatch(/\b\d+\.\d+\b/);
      if (!record.doi) {
        expect(record.officialSource).toMatch(/^https:\/\//);
        expect(record.linkLabel).toBe('Official source (no DOI)');
        expect(record.noDoiReason?.length).toBeGreaterThan(20);
      }
    }
    // The Challenge card cites listed Challenge sources, with no decimal fractions in its prose.
    const cardNotes = [...challengeSource.matchAll(/'Read: ([^']+)'/g)].map((m) => m[1]!);
    const linkBlock = challengeSource.slice(challengeSource.indexOf('const CHALLENGE_READING_LINKS'));
    const cardLinks = [...linkBlock.slice(0, linkBlock.indexOf('];')).matchAll(/\{ href: '([^']+)', label: '[^']+' \}/g)].map((m) => m[1]!);
    expect(cardNotes).toHaveLength(4);
    expect(cardLinks).toHaveLength(cardNotes.length);
    cardLinks.forEach((href, i) => {
      const listed = records.find((record) => urlOf(record) === href);
      expect(listed?.label.split(', '), href).toContain('Challenge');
      expect(cardNotes[i]).toContain(listed!.citation.replace(/\.$/, ''));
      expect(cardNotes[i]).not.toMatch(/\b\d+\.\d+\b/);
    });
  });

  it('keeps the README copy current and the worksheet list within the data', () => {
    expect(() =>
      execFileSync('node', [new URL('../scripts/reading-sync.mjs', import.meta.url).pathname, 'check'], { stdio: 'pipe' }),
    ).not.toThrow();
    const section = between(html);
    const list = between(readme);
    for (const record of records) {
      expect(section).toContain(escape(record.citation));
      expect(list).toContain(record.citation);
      expect(list).toContain(`](${urlOf(record)})`);
    }
    // docs/attack-challenge.md keeps its own shorter list: every source on it is one of these records.
    const worksheetList = worksheet.slice(worksheet.indexOf('## Further reading'));
    const worksheetUrls = [...worksheetList.matchAll(/\]\((https:\/\/[^)\s]+)\)/g)].map((m) => m[1]!);
    expect(worksheetUrls).toHaveLength(7);
    for (const url of worksheetUrls) expect(records.map(urlOf), url).toContain(url);
  });
});
