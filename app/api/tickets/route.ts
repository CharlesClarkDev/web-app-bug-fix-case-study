import { NextRequest, NextResponse } from 'next/server';
import { initialTickets, type Ticket } from '@/app/lib/tickets';

let tickets: Ticket[] = structuredClone(initialTickets);
let updateCalls = 0;
let refreshFailuresRemaining = 1;
let initialFailuresRemaining = 1;
let saveFailuresRemaining = 1;
let releaseStaleResponse: () => void = () => undefined;
let staleResponseReleased: Promise<void> = Promise.resolve();

function resetStaleResponseGate() {
  staleResponseReleased = new Promise((resolve) => { releaseStaleResponse = resolve; });
}
resetStaleResponseGate();

function waitForStaleRelease(signal: AbortSignal) {
  if (signal.aborted) return Promise.resolve();
  return Promise.race([staleResponseReleased, new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve(), { once: true }))]);
}

export async function GET(request:NextRequest) {
  const params = request.nextUrl.searchParams;
  const q = (params.get('q') ?? '').toLowerCase();
  const status = params.get('status') ?? 'All statuses';
  const scenario = params.get('scenario');
  if (scenario === 'stale' && q === 'north') await waitForStaleRelease(request.signal);
  if (scenario === 'refresh-error' && refreshFailuresRemaining > 0) {
    refreshFailuresRemaining -= 1;
    return NextResponse.json({message:'The local ticket service could not complete that request.'},{status:503});
  }
  if (scenario === 'initial-error' && initialFailuresRemaining > 0) {
    initialFailuresRemaining -= 1;
    return NextResponse.json({message:'The local ticket service could not complete that request.'},{status:503});
  }
  const found = scenario === 'empty' ? [] : tickets.filter(ticket => {
    const matches = `${ticket.id} ${ticket.organization} ${ticket.subject}`.toLowerCase().includes(q);
    return matches && (status === 'All statuses' || ticket.status === status);
  });
  return NextResponse.json(found);
}

export async function PATCH(request:NextRequest) {
  updateCalls += 1;
  if (request.nextUrl.searchParams.get('scenario') === 'save-error' && saveFailuresRemaining > 0) {
    saveFailuresRemaining -= 1;
    return NextResponse.json({message:'The local update was not saved. Try again.'},{status:503});
  }
  const body = await request.json() as {id:string;status:Ticket['status'];notes:string};
  tickets = tickets.map(ticket => ticket.id === body.id ? {...ticket,status:body.status,notes:body.notes} : ticket);
  return NextResponse.json({ticket:tickets.find(ticket=>ticket.id===body.id), updateCalls});
}

export async function DELETE() {
  tickets = structuredClone(initialTickets); updateCalls = 0;
  refreshFailuresRemaining = 1; initialFailuresRemaining = 1; saveFailuresRemaining = 1;
  resetStaleResponseGate();
  return NextResponse.json({reset:true});
}

export async function POST(request: NextRequest) {
  if (request.nextUrl.searchParams.get('release') === 'stale') releaseStaleResponse();
  return NextResponse.json({updateCalls});
}
