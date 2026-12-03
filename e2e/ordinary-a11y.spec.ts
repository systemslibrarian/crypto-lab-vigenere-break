import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('a shared link restores custom ciphertext and explains where it is saved', async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 850 });
  await page.goto('./#ct=ABCD%21&mk=7');
  const ciphertext = page.locator('#ct-input');
  await expect(ciphertext).toHaveValue('ABCD!');
  await expect(page.locator('#max-kl')).toHaveValue('7');
  await expect(ciphertext).toHaveAccessibleDescription(/Copying or sharing the link can include that text/);
  const result = await new AxeBuilder({ page }).include('#ct-input').include('#ct-share-note')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
});
