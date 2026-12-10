import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';
import { Login } from './auth/login';
import { Dashboard } from './dashboard/dashboard';
import { NewTicket } from './tickets/new-ticket';
import { TicketDetail } from './tickets/ticket-detail';
import { TicketList } from './tickets/ticket-list';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: '', component: TicketList, canActivate: [authGuard] },
  { path: 'new', component: NewTicket, canActivate: [authGuard] },
  { path: 'tickets/:id', component: TicketDetail, canActivate: [authGuard] },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
];
