export type Status = 'Open' | 'In progress' | 'Waiting' | 'Resolved';
export type Ticket = { id:string; organization:string; subject:string; requestedDate:string; priority:'Low'|'Normal'|'High'; status:Status; assignee:string; notes:string };

export const initialTickets: Ticket[] = [
  {id:'SQ-1842',organization:'Northstar Paper Co.',subject:'Invoice export includes duplicate line items',requestedDate:'2026-11-28',priority:'High',status:'Open',assignee:'Mara Chen',notes:'Reproduces with multi-page invoices.'},
  {id:'SQ-1838',organization:'Juniper Fieldworks',subject:'Unable to update team notification settings',requestedDate:'2026-11-27',priority:'Normal',status:'In progress',assignee:'Eli Navarro',notes:'Settings save after a second attempt.'},
  {id:'SQ-1831',organization:'Blue Oak Logistics',subject:'Dashboard total differs from monthly report',requestedDate:'2026-11-26',priority:'High',status:'Waiting',assignee:'Priya Shah',notes:'Requested a sample reporting period.'},
  {id:'SQ-1827',organization:'Copper Finch Studio',subject:'Invite link shows an expired notice',requestedDate:'2026-11-25',priority:'Normal',status:'Open',assignee:'Mara Chen',notes:'Synthetic sample ticket.'},
  {id:'SQ-1819',organization:'Moss Harbor Supply',subject:'Export button does not retain selected columns',requestedDate:'2026-11-23',priority:'Low',status:'Resolved',assignee:'Noah Kim',notes:'Resolved in the fictional queue.'},
  {id:'SQ-1811',organization:'Paper Kite Works',subject:'<img src=x onerror=alert(1)> =HYPERLINK("fixture")',requestedDate:'2026-11-21',priority:'Low',status:'Open',assignee:'Eli Navarro',notes:'Harmless HTML-like and formula-like synthetic fixture text.'},
];

export const statuses: Status[] = ['Open','In progress','Waiting','Resolved'];
