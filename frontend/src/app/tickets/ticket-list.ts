import { DatePipe, KeyValuePipe, LowerCasePipe } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { StatusBadge } from './status-badge';
import { categories, priorities, statuses, Ticket } from './ticket';

@Component({
  selector: 'app-ticket-list',
  imports: [FormsModule, RouterLink, DatePipe, KeyValuePipe, LowerCasePipe, StatusBadge],
  template: `
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-3xl font-semibold">Ärenden</h1>
        <p class="mt-1 text-muted">{{ tickets().length }} {{ tickets().length === 1 ? 'ärende' : 'ärenden' }} visas</p>
      </div>
      <a routerLink="/new" class="btn-primary">Nytt ärende</a>
    </div>

    @if (!auth.isAgent() && unreadCount()) {
      <p role="status" class="mt-6 rounded-xl bg-brand px-5 py-4 font-medium text-white">
        Du har {{ unreadCount() === 1 ? 'ett nytt svar' : unreadCount() + ' nya svar' }} från en handläggare. Öppna ärendet för att läsa.
      </p>
    }

    <div role="group" aria-label="Visa status" class="mt-8 flex gap-2 overflow-x-auto pb-1">
      <button type="button" (click)="setStatus('')" [attr.aria-pressed]="filter.status === ''"
              class="shrink-0 rounded-full px-4 py-1.5 text-sm font-medium"
              [class]="filter.status === '' ? 'bg-brand text-white' : 'bg-white text-ink ring-1 ring-line hover:bg-brand-tint'">Alla</button>
      @for (s of statuses | keyvalue: unsorted; track s.key) {
        <button type="button" (click)="setStatus(s.key)" [attr.aria-pressed]="filter.status === s.key"
                class="shrink-0 rounded-full px-4 py-1.5 text-sm font-medium"
                [class]="filter.status === s.key ? 'bg-brand text-white' : 'bg-white text-ink ring-1 ring-line hover:bg-brand-tint'">{{ s.value }}</button>
      }
    </div>

    <form (ngSubmit)="load()" class="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end" aria-label="Sök och filtrera ärenden">
      <div>
        <label for="search" class="label">Sök på rubrik</label>
        <input id="search" name="search" type="search" [(ngModel)]="filter.search" class="field" />
      </div>
      <div>
        <label for="category" class="label">Kategori</label>
        <select id="category" name="category" [(ngModel)]="filter.category" (change)="load()" class="field">
          <option value="">Alla</option>
          @for (c of categories | keyvalue: unsorted; track c.key) {
            <option [value]="c.key">{{ c.value }}</option>
          }
        </select>
      </div>
      <div>
        <label for="priority" class="label">Prioritet</label>
        <select id="priority" name="priority" [(ngModel)]="filter.priority" (change)="load()" class="field">
          <option value="">Alla</option>
          @for (p of priorities | keyvalue: unsorted; track p.key) {
            <option [value]="p.key">{{ p.value }}</option>
          }
        </select>
      </div>
      <button type="submit" class="btn-secondary">Sök</button>
    </form>

    <ul class="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
      @for (t of tickets(); track t.id) {
        <li class="relative flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-5 py-4 hover:bg-brand-tint/50">
          <div class="min-w-0">
            <a [routerLink]="['/tickets', t.id]" class="font-medium after:absolute after:inset-0 hover:text-brand-dark">{{ t.title }}</a>
            <p class="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">
              <span>{{ categories[t.category] }}</span>
              <span [class.font-medium]="t.priority === 'Urgent'" [class.text-urgent]="t.priority === 'Urgent'">Prioritet {{ priorities[t.priority] | lowercase }}</span>
              <span>{{ t.createdBy }}</span>
            </p>
          </div>
          <div class="flex items-center gap-4 text-sm text-muted">
            @if (!auth.isAgent() && t.hasUnreadReply) {
              <span class="rounded-full bg-brand px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-white">Nytt svar</span>
            }
            <app-status-badge [status]="t.status" />
            <time [attr.datetime]="t.createdAt">{{ t.createdAt | date: 'yyyy-MM-dd HH:mm' }}</time>
          </div>
        </li>
      } @empty {
        <li class="px-5 py-12 text-center">
          <p class="font-medium">Inga ärenden matchar filtren.</p>
          <p class="mt-1 text-sm text-muted">Välj Alla eller ändra sökningen för att se fler.</p>
        </li>
      }
    </ul>
  `,
})
export class TicketList {
  private http = inject(HttpClient);
  protected auth = inject(AuthService);

  readonly categories = categories;
  readonly priorities = priorities;
  readonly statuses = statuses;
  readonly unsorted = () => 0;

  filter = { search: '', status: '', category: '', priority: '' };
  tickets = signal<Ticket[]>([]);
  unreadCount = computed(() => this.tickets().filter((t) => t.hasUnreadReply).length);

  constructor() {
    this.load();
  }

  setStatus(status: string) {
    this.filter.status = status;
    this.load();
  }

  load() {
    // Skicka bara med de filter som är ifyllda.
    const params = new HttpParams({
      fromObject: Object.fromEntries(Object.entries(this.filter).filter(([, v]) => v)),
    });
    this.http.get<Ticket[]>('/api/tickets', { params }).subscribe((t) => this.tickets.set(t));
  }
}
