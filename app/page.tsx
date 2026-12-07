'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { formatDateOnly } from '@/app/lib/date';
import type { Status, Ticket } from '@/app/lib/tickets';

const statusOptions: Status[] = ['Open', 'In progress', 'Waiting', 'Resolved'];
const statusClass = (status: Status) => status.toLowerCase().replace(' ', '-');

function StatusBadge({ status }: { status: Status }) {
  return <span className={`status ${statusClass(status)}`}>{status}</span>;
}

function PriorityLabel({ priority }: { priority: Ticket['priority'] }) {
  return <span className={`priority ${priority.toLowerCase()}`}>{priority}</span>;
}

function Home() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All statuses');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshError, setRefreshError] = useState('');
  const [dialog, setDialog] = useState<Ticket | null>(null);
  const [savingTickets, setSavingTickets] = useState<Set<string>>(() => new Set());
  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const requestGeneration = useRef(0);
  const activeController = useRef<AbortController | null>(null);
  const editorSession = useRef(0);
  const saveInFlight = useRef(new Set<number>());
  const ticketsInFlight = useRef(new Set<string>());
  const hasLoaded = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  const demo = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('demo') ?? '';

  const load = useCallback(async (refresh = false) => {
    const generation = ++requestGeneration.current;
    activeController.current?.abort();
    const controller = new AbortController();
    activeController.current = controller;
    setLoading(true);
    setLoadError('');
    if (refresh) setRefreshError('');
    try {
      const params = new URLSearchParams({ q: query, status });
      if (demo === 'stale') params.set('scenario', 'stale');
      if (demo === 'empty') params.set('scenario', 'empty');
      if (demo === 'initial-error' && !hasLoaded.current) params.set('scenario', 'initial-error');
      if (demo === 'refresh-error' && refresh) params.set('scenario', 'refresh-error');
      const response = await fetch(`/api/tickets?${params}`, { signal: controller.signal });
      if (!response.ok) throw new Error('Ticket request failed');
      const result = (await response.json()) as Ticket[];
      if (generation !== requestGeneration.current) return;
      setTickets(result);
      setRefreshError('');
      hasLoaded.current = true;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (generation !== requestGeneration.current) return;
      if (hasLoaded.current) setRefreshError('Tickets could not be refreshed. Your current results are still available.');
      else setLoadError('Tickets could not be loaded. Try again to reload the queue.');
    } finally {
      if (generation === requestGeneration.current) setLoading(false);
    }
  }, [query, status, demo]);

  const loadRef = useRef(load);
  loadRef.current = load;

  function closeEditor() {
    editorSession.current += 1;
    setDialog(null);
  }

  useEffect(() => {
    let active = true;
    queueMicrotask(() => { if (active) void load(); });
    return () => {
      active = false;
      activeController.current?.abort();
      requestGeneration.current += 1;
    };
  }, [load]);

  useEffect(() => {
    if (!dialog) {
      returnFocus.current?.focus();
      return;
    }
    const previous = document.activeElement as HTMLElement | null;
    const firstControl = document.getElementById('edit-status');
    firstControl?.focus();
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        closeEditor();
      } else if (event.key === 'Tab') {
        const controls = Array.from(document.querySelectorAll<HTMLElement>('.dialog button:not([disabled]), .dialog select, .dialog textarea'));
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previous?.isConnected) requestAnimationFrame(() => previous.focus());
    };
  }, [dialog]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog) return;
    const session = editorSession.current;
    const ticketId = dialog.id;
    if (saveInFlight.current.has(session) || ticketsInFlight.current.has(ticketId)) return;
    saveInFlight.current.add(session);
    ticketsInFlight.current.add(ticketId);
    setSavingTickets((current) => new Set(current).add(ticketId));
    setMessage('');
    setSaveError('');
    const form = new FormData(event.currentTarget);
    try {
      const url = `/api/tickets${demo === 'save-error' ? '?scenario=save-error' : ''}`;
      const response = await fetch(url, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: ticketId, status: form.get('status'), notes: form.get('notes') }),
      });
      if (!response.ok) throw new Error('Save failed');
      if (editorSession.current === session) {
        setMessage(`Ticket ${ticketId} was updated.`);
        closeEditor();
      }
      await loadRef.current(true);
    } catch {
      if (editorSession.current === session) setSaveError('Changes were not saved. Try again to save this ticket.');
    } finally {
      saveInFlight.current.delete(session);
      ticketsInFlight.current.delete(ticketId);
      setSavingTickets((current) => {
        const next = new Set(current);
        next.delete(ticketId);
        return next;
      });
    }
  }

  const counts = useMemo(() => ({
    open: tickets.filter((ticket) => ticket.status === 'Open').length,
    progress: tickets.filter((ticket) => ticket.status === 'In progress').length,
    total: tickets.length,
  }), [tickets]);
  const dialogSaving = dialog !== null && savingTickets.has(dialog.id);

  function openEditor(ticket: Ticket, target: HTMLElement) {
    returnFocus.current = target;
    setMessage('');
    setSaveError('');
    editorSession.current += 1;
    setDialog(ticket);
  }

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand-mark" aria-hidden="true">S</div><div className="brand-title">Support Queue</div><div className="topbar-spacer" />
      <div className="workspace-label">Support Operations</div><div className="avatar" aria-label="Support lead: Casey Morgan">CM</div>
    </header>
    <main className="main">
      <div className="eyebrow">Workspace / Tickets</div><h1>Support queue</h1><p className="subtitle">A clear view of the conversations that need attention.</p>
      <section className="summary-row" aria-label="Queue summary">
        <div className="summary-card"><div className="summary-label">Open tickets</div><div className="summary-value">{counts.open}</div><div className="summary-note">Ready for review</div></div>
        <div className="summary-card"><div className="summary-label">In progress</div><div className="summary-value">{counts.progress}</div><div className="summary-note">Being worked on</div></div>
        <div className="summary-card"><div className="summary-label">All tickets</div><div className="summary-value">{counts.total}</div><div className="summary-note">Across the workspace</div></div>
      </section>
      <section className="queue-panel" aria-labelledby="queue-heading">
        <div className="queue-header"><h2 id="queue-heading">Tickets</h2><span className="count">{tickets.length} shown</span></div>
        <div className="controls">
          <div className="search-wrap"><label className="field-label" htmlFor="ticket-search">Search tickets</label><span className="search-icon" aria-hidden="true">⌕</span><input id="ticket-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ID, organization, or subject" /></div>
          <div><label className="field-label" htmlFor="status-filter">Status</label><select id="status-filter" value={status} onChange={(event) => setStatus(event.target.value)}><option>All statuses</option>{statusOptions.map((value) => <option key={value}>{value}</option>)}</select></div>
          <button className="refresh-button" type="button" onClick={() => void load(true)} disabled={loading}>↻ &nbsp;Refresh</button>
        </div>
        {refreshError && <div className="notice" role="alert"><span>{refreshError}</span><button type="button" onClick={() => void load(true)}>Retry refresh</button></div>}
        {loadError && <div className="initial-error" role="alert"><span>{loadError}</span><button type="button" onClick={() => void load(true)}>Retry loading tickets</button></div>}
        {loading && tickets.length === 0 ? <div className="loading" role="status" aria-live="polite">Loading tickets…</div> : null}
        {!loading && !loadError && tickets.length === 0 ? <div className="empty-state">No tickets match your search.</div> : null}
        {tickets.length > 0 && <>
          <div className="table-scroll"><table className="desktop-table"><caption className="sr-only">Support tickets</caption><thead><tr><th scope="col">Ticket</th><th scope="col">Priority</th><th scope="col">Status</th><th scope="col">Requested</th><th scope="col">Assignee</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead><tbody>
            {tickets.map((ticket) => <tr key={ticket.id}>
              <td><div className="ticket-id">{ticket.id}</div><div className="org">{ticket.organization}</div><div className="subject">{ticket.subject}</div></td>
              <td><PriorityLabel priority={ticket.priority} /></td><td><StatusBadge status={ticket.status} /></td><td><span className="date">{formatDateOnly(ticket.requestedDate)}</span></td><td><span className="assignee">{ticket.assignee}</span></td>
              <td><button className="edit-button" onClick={(event) => openEditor(ticket, event.currentTarget)}>Edit</button></td>
            </tr>)}
          </tbody></table></div>
          <div className="mobile-cards" aria-label="Ticket list">
            {tickets.map((ticket) => <article className="ticket-card" key={ticket.id}>
              <div className="card-top"><span className="ticket-id">{ticket.id}</span><StatusBadge status={ticket.status} /></div>
              <div className="card-organization"><span>Organization</span><h3>{ticket.organization}</h3></div><div className="card-subject-block"><span>Subject</span><p className="card-subject">{ticket.subject}</p></div>
              <dl className="card-details"><div><dt>Priority</dt><dd><PriorityLabel priority={ticket.priority} /></dd></div><div><dt>Requested</dt><dd>{formatDateOnly(ticket.requestedDate)}</dd></div><div><dt>Assignee</dt><dd>{ticket.assignee}</dd></div></dl>
              <button className="edit-button card-edit" onClick={(event) => openEditor(ticket, event.currentTarget)} aria-label={`Edit ticket ${ticket.id}`}>Edit ticket</button>
            </article>)}
          </div>
        </>}
      </section>
      {message && <div className="notice success-notice" role="status" aria-live="polite">{message}</div>}
    </main>
    {dialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeEditor(); }}>
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="edit-title" onSubmit={save}>
        <div className="dialog-head"><div><h2 id="edit-title">Edit ticket</h2><p>{dialog.id} · {dialog.organization}</p></div><button className="close-button" type="button" aria-label="Close edit ticket" onClick={closeEditor}>×</button></div>
        <div className="dialog-body"><div><label className="field-label" htmlFor="edit-status">Status</label><select id="edit-status" name="status" defaultValue={dialog.status}>{statusOptions.map((value) => <option key={value}>{value}</option>)}</select></div><div><label className="field-label" htmlFor="edit-notes">Notes</label><textarea id="edit-notes" name="notes" defaultValue={dialog.notes} /></div></div>
        <div className="dialog-foot">{saveError && <span className="form-message error" role="alert" aria-live="assertive">{saveError}</span>}<button className="cancel-button" type="button" onClick={closeEditor}>Cancel</button><button className="primary-button" type="submit" disabled={dialogSaving} aria-busy={dialogSaving}>{dialogSaving ? 'Saving…' : 'Save changes'}</button></div>
      </form>
    </div>}
  </div>;
}

export default Home;
