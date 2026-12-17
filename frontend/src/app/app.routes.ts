import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';
import { Login } from './auth/login';
import { Dashboard } from './dashboard/dashboard';
import { Inbox } from './inbox/inbox';
import { NewTicket } from './tickets/new-ticket';
import { TicketDetail } from './tickets/ticket-detail';
import { TicketList } from './tickets/ticket-list';

export const routes: Routes = [
  { path: 'login', component: Login, title: 'Logga in – Felanmälan' },
  { path: '', component: TicketList, title: 'Ärenden – Felanmälan', canActivate: [authGuard] },
  { path: 'new', component: NewTicket, title: 'Nytt ärende – Felanmälan', canActivate: [authGuard] },
  { path: 'tickets/:id', component: TicketDetail, title: 'Ärende – Felanmälan', canActivate: [authGuard] },
  { path: 'inbox', component: Inbox, title: 'Inkorg – Felanmälan', canActivate: [authGuard] },
  { path: 'dashboard', component: Dashboard, title: 'Översikt – Felanmälan', canActivate: [authGuard] },
];
