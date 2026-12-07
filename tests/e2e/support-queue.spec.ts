import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.request.delete('/api/tickets');
});

test('desktop user edits a ticket and sees the saved status', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Desktop workflow is covered at the desktop viewport.');
  const consoleErrors: string[] = [];
  const externalRequests: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  page.on('request', (request) => { if (!request.url().startsWith('http://127.0.0.1:3008')) externalRequests.push(request.url()); });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Support queue' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Ticket' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await expect(page.getByRole('dialog', { name: 'Edit ticket' })).toBeVisible();
  await page.getByLabel('Status', { exact: true }).last().selectOption('Resolved');
  await page.getByLabel('Notes').fill('Updated in the local browser check.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('status')).toContainText('Ticket SQ-1842 was updated');
  await expect(page.locator('.desktop-table tbody tr').filter({ hasText: 'SQ-1842' }).getByText('Resolved')).toBeVisible();
  expect(consoleErrors).toEqual([]);
  expect(externalRequests).toEqual([]);
});

test('mobile card layout has no document overflow and keeps edit reachable', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'Mobile layout is covered at the 390-pixel viewport.');
  const consoleErrors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Support queue' })).toBeVisible();
  const widths = await page.evaluate(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth }));
  expect(widths).toEqual({ viewport: 390, document: 390 });
  const card = page.locator('.ticket-card').filter({ hasText: 'SQ-1842' });
  await expect(card).toBeVisible();
  await expect(card.getByText('Organization')).toBeVisible();
  await expect(card.getByText('Priority')).toBeVisible();
  await expect(card.getByText('Open', { exact: true })).toBeVisible();
  const edit = card.getByRole('button', { name: 'Edit ticket SQ-1842' });
  await expect(edit).toBeVisible();
  await edit.click();
  await expect(page.getByRole('dialog', { name: 'Edit ticket' })).toBeVisible();
  await page.getByRole('button', { name: 'Close edit ticket' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Status', { exact: true }).last()).toBeFocused();
  expect(consoleErrors).toEqual([]);
});

test('refresh failure preserves rows and retry recovers', async ({ page }, testInfo) => {
  await page.goto('/?demo=refresh-error');
  const ticket = testInfo.project.name === 'mobile-chromium'
    ? page.locator('.mobile-cards .ticket-id').filter({ hasText: 'SQ-1842' })
    : page.locator('.desktop-table .ticket-id').filter({ hasText: 'SQ-1842' });
  await expect(ticket).toBeVisible();
  await page.getByRole('button', { name: /Refresh/ }).click();
  await expect(page.locator('.notice[role="alert"]')).toContainText('current results are still available');
  await expect(ticket).toBeVisible();
  await page.getByRole('button', { name: 'Retry refresh' }).click();
  await expect(page.locator('.notice[role="alert"]')).toHaveCount(0);
  await expect(ticket).toBeVisible();
});

test('a completed save cannot close a newer editor or discard its draft', async ({ page }, testInfo) => {
  let releaseFirstSave!: () => void;
  let signalFirstSave!: () => void;
  const firstSaveGate = new Promise<void>((resolve) => { releaseFirstSave = resolve; });
  const firstSaveStarted = new Promise<void>((resolve) => { signalFirstSave = resolve; });
  let heldFirstSave = false;
  await page.route('**/api/tickets', async (route, request) => {
    if (request.method() === 'PATCH' && !heldFirstSave) {
      heldFirstSave = true;
      signalFirstSave();
      await firstSaveGate;
    }
    await route.continue();
  });

  await page.goto('/');
  const editFirst = testInfo.project.name === 'mobile-chromium'
    ? page.getByRole('button', { name: 'Edit ticket SQ-1842' })
    : page.locator('.desktop-table tbody tr').filter({ hasText: 'SQ-1842' }).getByRole('button', { name: 'Edit' });
  await editFirst.click();
  await page.getByLabel('Notes').fill('Ticket A saved while another editor is open.');
  const firstResponse = page.waitForResponse((response) => response.request().method() === 'PATCH' && response.url().includes('/api/tickets'));
  await page.getByRole('button', { name: 'Save changes' }).click();
  await firstSaveStarted;

  await page.getByRole('button', { name: 'Cancel' }).click();
  const reopenFirst = testInfo.project.name === 'mobile-chromium'
    ? page.getByRole('button', { name: 'Edit ticket SQ-1842' })
    : page.locator('.desktop-table tbody tr').filter({ hasText: 'SQ-1842' }).getByRole('button', { name: 'Edit' });
  await reopenFirst.click();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await page.getByRole('button', { name: 'Cancel' }).click();

  const editSecond = testInfo.project.name === 'mobile-chromium'
    ? page.getByRole('button', { name: 'Edit ticket SQ-1811' })
    : page.locator('.desktop-table tbody tr').filter({ hasText: 'SQ-1811' }).getByRole('button', { name: 'Edit' });
  await editSecond.click();
  await page.getByLabel('Notes').fill('Unsaved draft for ticket B.');

  releaseFirstSave();
  await firstResponse;
  await expect(page.getByRole('dialog', { name: 'Edit ticket' })).toBeVisible();
  await expect(page.getByLabel('Notes')).toHaveValue('Unsaved draft for ticket B.');
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeEnabled();
});

test('a successful search clears an obsolete refresh failure', async ({ page }, testInfo) => {
  await page.goto('/?demo=refresh-error');
  const firstTicket = testInfo.project.name === 'mobile-chromium'
    ? page.locator('.mobile-cards .ticket-id').filter({ hasText: 'SQ-1842' })
    : page.locator('.desktop-table .ticket-id').filter({ hasText: 'SQ-1842' });
  await expect(firstTicket).toBeVisible();
  await page.getByRole('button', { name: /Refresh/ }).click();
  await expect(page.locator('.notice[role="alert"]')).toContainText('current results are still available');

  await page.getByLabel('Search tickets').fill('Paper Kite');
  const matchingTicket = testInfo.project.name === 'mobile-chromium'
    ? page.locator('.mobile-cards .ticket-id').filter({ hasText: 'SQ-1811' })
    : page.locator('.desktop-table .ticket-id').filter({ hasText: 'SQ-1811' });
  await expect(matchingTicket).toBeVisible();
  await expect(page.locator('.notice[role="alert"]')).toHaveCount(0);
});

test('local stale-response control releases the older search after the newer result', async ({ page }, testInfo) => {
  await page.goto('/?demo=stale');
  const rowSelector = testInfo.project.name === 'mobile-chromium' ? '.mobile-cards .ticket-card' : '.desktop-table tbody tr';
  const idSelector = testInfo.project.name === 'mobile-chromium' ? '.mobile-cards .ticket-id' : '.desktop-table .ticket-id';
  await expect(page.locator(idSelector).filter({ hasText: 'SQ-1842' }).first()).toBeVisible();
  const search = page.getByLabel('Search tickets');
  const olderRequest = page.waitForRequest((request) => request.url().includes('q=North'));
  await search.fill('North');
  await olderRequest;
  await search.fill('Paper Kite');
  await expect(page.locator(idSelector).filter({ hasText: 'SQ-1811' }).first()).toBeVisible();
  await expect(page.locator(rowSelector)).toHaveCount(1);
  await page.request.post('/api/tickets?release=stale');
  await expect(page.locator(rowSelector)).toHaveCount(1);
  await expect(page.locator(idSelector)).toHaveText(['SQ-1811']);
});

test('local update counter records one same-tick save submission', async ({ page }, testInfo) => {
  let updateRequests = 0;
  page.on('request', (request) => { if (request.method() === 'PATCH' && request.url().includes('/api/tickets')) updateRequests += 1; });
  await page.goto('/');
  const editButton = testInfo.project.name === 'mobile-chromium'
    ? page.getByRole('button', { name: 'Edit ticket SQ-1842' })
    : page.getByRole('button', { name: 'Edit', exact: true }).first();
  await editButton.click();
  await page.evaluate(() => {
    const form = document.querySelector('.dialog');
    if (!form) throw new Error('Edit form not found');
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await expect(page.getByRole('status')).toContainText('Ticket SQ-1842 was updated');
  expect(updateRequests).toBe(1);
  expect(await (await page.request.post('/api/tickets')).json()).toMatchObject({ updateCalls: 1 });
});
