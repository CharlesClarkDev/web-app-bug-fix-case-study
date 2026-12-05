import { expect, test } from '@playwright/test';

test('Support Queue baseline renders fictional tickets', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Support queue' })).toBeVisible();
  await expect(page.getByRole('table').getByText('SQ-1842')).toBeVisible();
});
