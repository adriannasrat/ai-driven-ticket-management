import { DatePipe, KeyValuePipe } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { categories, priorities, statuses, Ticket } from './ticket';

@Component({
  selector: 'app-ticket-list',
  imports: [FormsModule, RouterLink, DatePipe, KeyValuePipe],
  template: `
    <div class="mb-4 flex items-center justify-between">
      <h1 class="text-2xl font-semibold">Ärenden</h1>
      <a routerLink="/new" class="rounded bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800">
        Nytt ärende
      </a>
    </div>

    <form (ngSubmit)="load()" class="mb-4 flex flex-wrap items-end gap-3" aria-label="Filtrera ärenden">
      <div>
        <label for="search" class="block text-sm font-medium">Sök</label>
        <input id="search" name="search" [(ngModel)]="filter.search" class="rounded border p-2" />
      </div>
      <div>
        <label for="status" class="block text-sm font-medium">Status</label>
        <select id="status" name="status" [(ngModel)]="filter.status" class="rounded border p-2">
          <option value="">Alla</option>
          @for (s of statuses | keyvalue: unsorted; track s.key) {
            <option [value]="s.key">{{ s.value }}</option>
          }
        </select>
      </div>
      <div>
        <label for="category" class="block text-sm font-medium">Kategori</label>
        <select id="category" name="category" [(ngModel)]="filter.category" class="rounded border p-2">
          <option value="">Alla</option>
          @for (c of categories | keyvalue: unsorted; track c.key) {
            <option [value]="c.key">{{ c.value }}</option>
          }
        </select>
      </div>
      <div>
        <label for="priority" class="block text-sm font-medium">Prioritet</label>
        <select id="priority" name="priority" [(ngModel)]="filter.priority" class="rounded border p-2">
          <option value="">Alla</option>
          @for (p of priorities | keyvalue: unsorted; track p.key) {
            <option [value]="p.key">{{ p.value }}</option>
          }
        </select>
      </div>
      <button type="submit" class="rounded border bg-white px-4 py-2 font-medium hover:bg-gray-100">Filtrera</button>
    </form>

    <div class="overflow-x-auto">
    <table class="w-full border bg-white text-left text-sm">
      <thead class="bg-gray-100">
        <tr>
          <th scope="col" class="p-2">Titel</th>
          <th scope="col" class="p-2">Kategori</th>
          <th scope="col" class="p-2">Prioritet</th>
          <th scope="col" class="p-2">Status</th>
          <th scope="col" class="p-2">Skapad</th>
        </tr>
      </thead>
      <tbody>
        @for (t of tickets(); track t.id) {
          <tr class="border-t">
            <td class="p-2"><a [routerLink]="['/tickets', t.id]" class="text-blue-700 underline">{{ t.title }}</a></td>
            <td class="p-2">{{ categories[t.category] }}</td>
            <td class="p-2">{{ priorities[t.priority] }}</td>
            <td class="p-2">{{ statuses[t.status] }}</td>
            <td class="p-2">{{ t.createdAt | date: 'yyyy-MM-dd HH:mm' }}</td>
          </tr>
        } @empty {
          <tr><td colspan="5" class="p-4 text-center text-gray-600">Inga ärenden hittades.</td></tr>
        }
      </tbody>
    </table>
    </div>
  `,
})
export class TicketList {
  private http = inject(HttpClient);

  readonly categories = categories;
  readonly priorities = priorities;
  readonly statuses = statuses;
  readonly unsorted = () => 0;

  filter = { search: '', status: '', category: '', priority: '' };
  tickets = signal<Ticket[]>([]);

  constructor() {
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
