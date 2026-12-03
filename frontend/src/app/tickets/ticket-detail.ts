import { DatePipe, KeyValuePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { categories, priorities, statuses, Ticket } from './ticket';

@Component({
  selector: 'app-ticket-detail',
  imports: [FormsModule, RouterLink, DatePipe, KeyValuePipe],
  template: `
    <a routerLink="/" class="text-sm underline">Tillbaka till ärenden</a>

    @if (ticket(); as t) {
      <h1 class="mt-2 text-2xl font-semibold">{{ t.title }}</h1>
      <p class="text-sm text-gray-600">{{ t.createdBy }}, {{ t.createdAt | date: 'yyyy-MM-dd HH:mm' }}</p>
      <p class="mt-4 whitespace-pre-line rounded border bg-white p-4">{{ t.description }}</p>

      @if (auth.isAgent()) {
        <section aria-labelledby="ai-heading" class="mt-6 rounded border border-blue-200 bg-blue-50 p-4">
          <h2 id="ai-heading" class="font-semibold">AI-förslag</h2>
          @if (t.aiCategory && t.aiPriority) {
            <p>Kategori: {{ categories[t.aiCategory] }}, prioritet: {{ priorities[t.aiPriority] }}</p>
          } @else {
            <p>AI:n gav inget förslag för det här ärendet.</p>
          }
          @if (t.reviewedAt) {
            <p class="text-sm text-gray-700">Granskat {{ t.reviewedAt | date: 'yyyy-MM-dd HH:mm' }}</p>
          }
        </section>

        <form (ngSubmit)="save()" class="mt-6 flex flex-wrap items-end gap-3" aria-label="Granska ärende">
          <div>
            <label for="category" class="block text-sm font-medium">Kategori</label>
            <select id="category" name="category" [(ngModel)]="form.category" class="rounded border p-2">
              @for (c of categories | keyvalue: unsorted; track c.key) {
                <option [value]="c.key">{{ c.value }}</option>
              }
            </select>
          </div>
          <div>
            <label for="priority" class="block text-sm font-medium">Prioritet</label>
            <select id="priority" name="priority" [(ngModel)]="form.priority" class="rounded border p-2">
              @for (p of priorities | keyvalue: unsorted; track p.key) {
                <option [value]="p.key">{{ p.value }}</option>
              }
            </select>
          </div>
          <div>
            <label for="status" class="block text-sm font-medium">Status</label>
            <select id="status" name="status" [(ngModel)]="form.status" class="rounded border p-2">
              @for (s of statuses | keyvalue: unsorted; track s.key) {
                <option [value]="s.key">{{ s.value }}</option>
              }
            </select>
          </div>
          <button type="submit" class="rounded bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800">
            Spara
          </button>
        </form>

        @if (saved()) {
          <p role="status" class="mt-2 text-sm text-green-800">Ärendet är sparat.</p>
        }
      } @else {
        <p class="mt-4">Kategori: {{ categories[t.category] }}, prioritet: {{ priorities[t.priority] }}, status: {{ statuses[t.status] }}</p>
      }
    }
  `,
})
export class TicketDetail implements OnInit {
  private http = inject(HttpClient);
  protected auth = inject(AuthService);

  readonly id = input.required<string>();
  readonly categories = categories;
  readonly priorities = priorities;
  readonly statuses = statuses;
  readonly unsorted = () => 0;

  ticket = signal<Ticket | null>(null);
  saved = signal(false);
  form = { category: '', priority: '', status: '' };

  ngOnInit() {
    this.load();
  }

  load() {
    this.http.get<Ticket>(`/api/tickets/${this.id()}`).subscribe((t) => {
      this.ticket.set(t);
      this.form = { category: t.category, priority: t.priority, status: t.status };
    });
  }

  save() {
    this.http.put(`/api/tickets/${this.id()}`, this.form).subscribe(() => {
      this.saved.set(true);
      this.load();
    });
  }
}
