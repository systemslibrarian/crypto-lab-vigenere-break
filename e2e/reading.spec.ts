import { expect, test } from '@playwright/test';
import { assertThisLab } from './identity';

const dois = [
  '10.3384/ecp2020171007',
  '10.1080/01611190600803819',
  '10.1080/0161-119491882928',
  '10.1002/j.1538-7305.1949.tb00928.x',
  '10.1080/01611194.2023.2275583',
  '10.1080/01611190802336097',
  '10.17487/RFC4949',
  '10.17487/RFC8439',
];

const official = [
  'https://www.nsa.gov/portals/75/documents/news-features/declassified-documents/friedman-documents/publications/folder_233/41761039080018.pdf',
  'https://ep.liu.se/en/conference-article.aspx?Article_No=11&issue=149&series=ecp',
  'https://www.cryptool.org/en/ctbook/',
];

test('Further reading is initially visible outside main with pinned links in order', async ({ page }) => {
  await assertThisLab(page, '.');
  const section = page.locator('#further-reading');
  await expect(section).toBeVisible();
  await expect(section.getByRole('heading', { name: 'Further reading' })).toBeVisible();
  expect(await section.evaluate((node) => node.closest('main'))).toBeNull();
  await expect(section.locator('li')).toHaveCount(11);
  const links = section.locator('a[href^="https://doi.org/"]');
  await expect(links).toHaveCount(dois.length);
  expect(await links.evaluateAll((nodes) => nodes.map((node) => ({ text: node.textContent, href: (node as HTMLAnchorElement).href })))).toEqual(
    dois.map((doi) => ({ text: `doi:${doi}`, href: `https://doi.org/${doi}` })),
  );
  const hrefs = await section.locator('a:not([href^="https://doi.org/"])').evaluateAll((nodes) => nodes.map((node) => (node as HTMLAnchorElement).href));
  expect(hrefs).toEqual(official);
});
