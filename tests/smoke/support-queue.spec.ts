import { expect, test } from '@playwright/test';

test('Support Queue baseline renders fictional tickets', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Support queue' })).toBeVisible();
  await expect(page.getByText('SQ-1842')).toBeVisible();
});
