'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Status, Ticket } from '@/app/lib/tickets';

function formatDate(value:string) {
  return new Date(value).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
}

export default function Home() {
  const [tickets,setTickets] = useState<Ticket[]>([]);
  const [query,setQuery] = useState('');
  const [status,setStatus] = useState('All statuses');
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [dialog,setDialog] = useState<Ticket|null>(null);
  const [saving,setSaving] = useState(false);
  const [message,setMessage] = useState('');
  const [saveError,setSaveError] = useState('');
  const demo = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('demo') ?? '';

  const load = useCallback(async (refresh=false) => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({q:query,status});
      if (demo === 'stale') params.set('scenario', 'stale');
      if (demo === 'refresh-error' && refresh) params.set('scenario','refresh-error');
      if (demo === 'initial-error' && !refresh) params.set('scenario','initial-error');
      if (demo === 'empty') params.set('scenario','empty');
      const response = await fetch(`/api/tickets?${params}`);
      if (!response.ok) throw new Error('Ticket request failed');
      setTickets(await response.json());
    } catch {
      setTickets([]);
      setError('Tickets could not be loaded.');
    } finally { setLoading(false); }
  },[query,status,demo]);

  useEffect(()=>{ const timer=window.setTimeout(()=>void load(),0); return ()=>window.clearTimeout(timer); },[load]);

  async function save(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog) return;
    const form = new FormData(event.currentTarget);
    await Promise.resolve();
    setSaving(true); setMessage(''); setSaveError('');
    try {
      const response = await fetch(`/api/tickets${demo==='save-error'?'?scenario=save-error':''}`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({id:dialog.id,status:form.get('status'),notes:form.get('notes')})});
      if (!response.ok) throw new Error('Save failed');
      setMessage('Changes saved.'); setDialog(null); await load();
    } catch { setSaveError('Changes were not saved. Please try again.'); }
    finally { setSaving(false); }
  }

  const counts=useMemo(()=>({open:tickets.filter(t=>t.status==='Open').length,progress:tickets.filter(t=>t.status==='In progress').length,total:tickets.length}),[tickets]);
  const onSearch=(value:string)=>setQuery(value);
  const ticketRows=tickets;

  return <div className="app-shell">
    <header className="topbar"><div className="brand-mark" aria-hidden="true">S</div><div className="brand-title">Support Queue</div><div className="topbar-spacer"/><div className="workspace-label">Support Operations</div><div className="avatar" aria-label="Signed in as Casey Morgan">CM</div></header>
    <main className="main">
      <div className="eyebrow">Workspace / Tickets</div><h1>Support queue</h1><p className="subtitle">A clear view of the conversations that need attention.</p>
      <section className="summary-row" aria-label="Queue summary">
        <div className="summary-card"><div className="summary-label">Open tickets</div><div className="summary-value">{counts.open}</div><div className="summary-note">Ready for review</div></div>
        <div className="summary-card"><div className="summary-label">In progress</div><div className="summary-value">{counts.progress}</div><div className="summary-note">Being worked on</div></div>
        <div className="summary-card"><div className="summary-label">All tickets</div><div className="summary-value">{counts.total}</div><div className="summary-note">Across the workspace</div></div>
      </section>
      <section className="queue-panel" aria-labelledby="queue-heading">
        <div className="queue-header"><h2 id="queue-heading">Tickets</h2><span className="count">{tickets.length} shown</span></div>
        <div className="controls"><div className="search-wrap"><label className="field-label" htmlFor="ticket-search">Search tickets</label><span className="search-icon" aria-hidden="true">⌕</span><input id="ticket-search" value={query} onChange={e=>onSearch(e.target.value)} placeholder="ID, organization, or subject"/></div>
          <div><label className="field-label" htmlFor="status-filter">Status</label><select id="status-filter" value={status} onChange={e=>setStatus(e.target.value)}><option>All statuses</option><option>Open</option><option>In progress</option><option>Waiting</option><option>Resolved</option></select></div>
          <button className="refresh-button" onClick={()=>void load(true)}>↻ &nbsp;Refresh</button>
        </div>
        {error&&<div className="error-state" role="alert">{error}</div>}
        {loading?<div className="loading" role="status">Loading tickets…</div>:tickets.length===0&&!error?<div className="empty-state">No tickets match your search.</div>:<div className="table-scroll"><table className="desktop-table"><thead><tr><th>Ticket</th><th>Priority</th><th>Status</th><th>Requested</th><th>Assignee</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
          {ticketRows.map(ticket=><tr key={ticket.id}><td><div className="ticket-id">{ticket.id}</div><div className="org">{ticket.organization}</div><div className="subject">{ticket.subject}</div></td><td><span className={`priority ${ticket.priority.toLowerCase()}`}>{ticket.priority}</span></td><td><span className={`status ${ticket.status.toLowerCase().replace(' ','-')}`}>{ticket.status}</span></td><td><span className="date">{formatDate(ticket.requestedDate)}</span></td><td><span className="assignee">{ticket.assignee}</span></td><td><button className="edit-button" onClick={()=>{setDialog(ticket);setMessage('');setSaveError('');}}>Edit</button></td></tr>)}
        </tbody></table></div>}
      </section>
    </main>
    {message&&<div role="status" aria-live="polite" className="notice">{message}</div>}
    {dialog&&<div className="modal-backdrop"><form className="dialog" role="dialog" aria-modal="true" aria-labelledby="edit-title" onSubmit={save}>
      <div className="dialog-head"><div><h2 id="edit-title">Edit ticket</h2><p>{dialog.id} · {dialog.organization}</p></div><button className="close-button" type="button" aria-label="Close edit ticket" onClick={()=>setDialog(null)}>×</button></div>
      <div className="dialog-body"><div><label className="field-label" htmlFor="edit-status">Status</label><select id="edit-status" name="status" defaultValue={dialog.status}>{(['Open','In progress','Waiting','Resolved'] as Status[]).map(s=><option key={s}>{s}</option>)}</select></div><div><label className="field-label" htmlFor="edit-notes">Notes</label><textarea id="edit-notes" name="notes" defaultValue={dialog.notes}/></div></div>
      <div className="dialog-foot">{saveError&&<span className="form-message error" role="alert">{saveError}</span>}<button className="cancel-button" type="button" onClick={()=>setDialog(null)}>Cancel</button><button className="primary-button" type="submit" disabled={saving}>{saving?'Saving…':'Save changes'}</button></div>
    </form></div>}
  </div>;
}
