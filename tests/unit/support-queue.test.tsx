import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Home from '@/app/page';
import { formatDateOnly } from '@/app/lib/date';
import { initialTickets, type Ticket } from '@/app/lib/tickets';

function response(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function filterTickets(url: string): Ticket[] {
  const parsed = new URL(url, 'http://local.test');
  const query = parsed.searchParams.get('q')?.toLowerCase() ?? '';
  const status = parsed.searchParams.get('status') ?? 'All statuses';
  return initialTickets.filter((ticket) => `${ticket.id} ${ticket.organization} ${ticket.subject}`.toLowerCase().includes(query)
    && (status === 'All statuses' || ticket.status === status));
}

function installFetch(impl?: (url: string, init?: RequestInit) => Promise<Response>) {
  const mock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (impl) return impl(url, init);
    if (init?.method === 'PATCH') return Promise.resolve(response({ ok: true }));
    return Promise.resolve(response(filterTickets(url)));
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

async function renderLoaded() {
  render(<Home />);
  await screen.findAllByText('SQ-1842');
}

function ticketCount(id: string) {
  return [...document.querySelectorAll('.ticket-id')].filter((element) => element.textContent === id).length;
}

async function waitForTicket(id: string) {
  await waitFor(() => expect(ticketCount(id)).toBeGreaterThan(0));
}

describe('date-only values', () => {
  it('formats the same calendar date in UTC and a negative-offset time zone', () => {
    process.env.TZ = 'UTC';
    const utc = formatDateOnly('2026-11-28');
    process.env.TZ = 'America/New_York';
    const newYork = formatDateOnly('2026-11-28');
    expect(utc).toBe('Nov 28, 2026');
    expect(newYork).toBe(utc);
  });

  it('shows an explicit safe value for invalid calendar dates', () => {
    expect(formatDateOnly('2026-02-30')).toBe('Invalid date');
    expect(formatDateOnly('not-a-date')).toBe('Invalid date');
  });
});

describe('Support Queue states and behavior', () => {
  beforeEach(() => { window.history.replaceState(null, '', '/'); });
  afterEach(() => { process.env.TZ = 'UTC'; });

  it('shows an initial loading state until the request resolves', async () => {
    const pending = deferred<Response>();
    installFetch(() => pending.promise);
    render(<Home />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading tickets');
    await act(async () => pending.resolve(response(initialTickets)));
    await waitForTicket('SQ-1842');
  });

  it('shows an initial-load error and allows the user to retry', async () => {
    let calls = 0;
    installFetch(() => Promise.resolve(++calls === 1 ? response({}, 503) : response(initialTickets)));
    window.history.replaceState(null, '', '/?demo=initial-error');
    render(<Home />);
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded');
    fireEvent.click(screen.getByRole('button', { name: 'Retry loading tickets' }));
    await waitForTicket('SQ-1842');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows an empty result state', async () => {
    installFetch(() => Promise.resolve(response([])));
    render(<Home />);
    expect(await screen.findByText('No tickets match your search.')).toBeVisible();
  });

  it('keeps the latest query when an older request completes last', async () => {
    const oldRequest = deferred<Response>();
    const newRequest = deferred<Response>();
    const fetchMock = installFetch((url) => {
      const query = new URL(url, 'http://local.test').searchParams.get('q');
      if (query === 'North') return oldRequest.promise;
      if (query === 'Paper') return newRequest.promise;
      return Promise.resolve(response(initialTickets));
    });
    await renderLoaded();
    const search = screen.getByLabelText('Search tickets');
    fireEvent.change(search, { target: { value: 'North' } });
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes('q=North'))).toBe(true));
    fireEvent.change(search, { target: { value: 'Paper' } });
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes('q=Paper'))).toBe(true));
    await act(async () => newRequest.resolve(response([initialTickets[5]])));
    await waitForTicket('SQ-1811');
    await act(async () => oldRequest.resolve(response([initialTickets[0]])));
    expect(ticketCount('SQ-1811')).toBeGreaterThan(0);
    expect(ticketCount('SQ-1842')).toBe(0);
  });

  it('does not surface an intentional abort as a user-facing error', async () => {
    installFetch((url, init) => {
      const query = new URL(url, 'http://local.test').searchParams.get('q');
      if (query) return new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError'))));
      return Promise.resolve(response(initialTickets));
    });
    await renderLoaded();
    fireEvent.change(screen.getByLabelText('Search tickets'), { target: { value: 'North' } });
    await waitFor(() => expect(screen.getByLabelText('Search tickets')).toHaveValue('North'));
    fireEvent.change(screen.getByLabelText('Search tickets'), { target: { value: 'Paper' } });
    await waitForTicket('SQ-1811');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('filters by status and searches ticket ID, organization, and subject', async () => {
    installFetch();
    await renderLoaded();
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Waiting' } });
    await waitForTicket('SQ-1831');
    expect(ticketCount('SQ-1842')).toBe(0);
    fireEvent.change(screen.getByLabelText('Search tickets'), { target: { value: 'Blue Oak' } });
    expect(await screen.findAllByText('Blue Oak Logistics')).toHaveLength(2);
    fireEvent.change(screen.getByLabelText('Search tickets'), { target: { value: 'dashboard total' } });
    await waitForTicket('SQ-1831');
    fireEvent.change(screen.getByLabelText('Search tickets'), { target: { value: 'SQ-1831' } });
    expect(await screen.findAllByText('Blue Oak Logistics')).toHaveLength(2);
  });

  it('preserves loaded rows after refresh failure and retry recovers', async () => {
    let gets = 0;
    installFetch(() => Promise.resolve(++gets === 2 ? response({}, 503) : response(initialTickets)));
    await renderLoaded();
    fireEvent.click(screen.getByRole('button', { name: /Refresh/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('current results are still available');
    expect(ticketCount('SQ-1842')).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Retry refresh' }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(ticketCount('SQ-1842')).toBeGreaterThan(0);
  });

  it('submits one update for two same-tick activations', async () => {
    const update = deferred<Response>();
    const fetchMock = installFetch((_url, init) => init?.method === 'PATCH' ? update.promise : Promise.resolve(response(initialTickets)));
    await renderLoaded();
    fireEvent.click(document.querySelector('.desktop-table .edit-button')!);
    const form = screen.getByRole('dialog');
    act(() => { fireEvent.submit(form); fireEvent.submit(form); });
    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
    await act(async () => update.resolve(response({ ok: true })));
    expect(await screen.findByRole('status')).toHaveTextContent('Ticket SQ-1842 was updated');
  });

  it('releases the update guard after failure so save can be retried', async () => {
    let patches = 0;
    installFetch((_url, init) => {
      if (init?.method === 'PATCH') return Promise.resolve(++patches === 1 ? response({}, 503) : response({ ok: true }));
      return Promise.resolve(response(initialTickets));
    });
    await renderLoaded();
    fireEvent.click(document.querySelector('.desktop-table .edit-button')!);
    fireEvent.submit(screen.getByRole('dialog'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Changes were not saved');
    fireEvent.submit(screen.getByRole('dialog'));
    expect(await screen.findByRole('status')).toHaveTextContent('Ticket SQ-1842 was updated');
    expect(patches).toBe(2);
  });

  it('announces successful saves', async () => {
    installFetch();
    await renderLoaded();
    fireEvent.click(document.querySelector('.desktop-table .edit-button')!);
    fireEvent.change(document.getElementById('edit-status')!, { target: { value: 'Resolved' } });
    fireEvent.submit(screen.getByRole('dialog'));
    expect(await screen.findByRole('status')).toHaveTextContent('Ticket SQ-1842 was updated');
  });

  it('renders HTML-like fixture content as inert text', async () => {
    installFetch();
    await renderLoaded();
    expect(screen.getAllByText('<img src=x onerror=alert(1)> =HYPERLINK("fixture")')).toHaveLength(2);
    expect(document.querySelector('img')).not.toBeInTheDocument();
    expect(document.querySelector('script')).not.toBeInTheDocument();
  });

  it('keeps edit dialog keyboard focus usable and returns focus to its trigger', async () => {
    installFetch();
    await renderLoaded();
    const trigger = document.querySelector('.desktop-table .edit-button') as HTMLButtonElement;
    trigger.focus();
    fireEvent.click(trigger);
    expect(document.getElementById('edit-status')).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });
});
