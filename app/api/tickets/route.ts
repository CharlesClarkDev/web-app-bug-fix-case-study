import { NextRequest, NextResponse } from 'next/server';
import { initialTickets, type Ticket } from '@/app/lib/tickets';

let tickets: Ticket[] = structuredClone(initialTickets);
let updateCalls = 0;
let releaseStaleResponse: () => void = () => undefined;
let staleResponseReleased: Promise<void> = Promise.resolve();
function resetStaleResponseGate() {
  staleResponseReleased = new Promise(resolve => { releaseStaleResponse = resolve; });
}
resetStaleResponseGate();

export async function GET(request:NextRequest) {
  const params = request.nextUrl.searchParams;
  const q = (params.get('q') ?? '').toLowerCase();
  const status = params.get('status') ?? 'All statuses';
  const scenario = params.get('scenario');
  if (scenario === 'stale' && q === 'north') await staleResponseReleased;
  if (scenario === 'refresh-error' || scenario === 'initial-error') return NextResponse.json({message:'The local ticket service could not complete that request.'},{status:503});
  const found = scenario === 'empty' ? [] : tickets.filter(ticket => {
    const matches = `${ticket.id} ${ticket.organization} ${ticket.subject}`.toLowerCase().includes(q);
    return matches && (status === 'All statuses' || ticket.status === status);
  });
  return NextResponse.json(found);
}

export async function PATCH(request:NextRequest) {
  updateCalls += 1;
  if (request.nextUrl.searchParams.get('scenario') === 'save-error') return NextResponse.json({message:'The local update was not saved. Try again.'},{status:503});
  const body = await request.json() as {id:string;status:Ticket['status'];notes:string};
  tickets = tickets.map(ticket => ticket.id === body.id ? {...ticket,status:body.status,notes:body.notes} : ticket);
  return NextResponse.json({ticket:tickets.find(ticket=>ticket.id===body.id), updateCalls});
}

export async function DELETE() {
  tickets = structuredClone(initialTickets); updateCalls = 0;
  resetStaleResponseGate();
  return NextResponse.json({reset:true});
}

export async function POST(request:NextRequest) {
  if (request.nextUrl.searchParams.get('release') === 'stale') releaseStaleResponse();
  return NextResponse.json({updateCalls});
}
