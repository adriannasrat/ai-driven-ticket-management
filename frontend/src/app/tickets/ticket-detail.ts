import { DatePipe, KeyValuePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { categories, priorities, statuses, SuggestedReply, Ticket } from './ticket';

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

        <p role="status" class="mt-2 text-sm text-green-800">{{ saved() ? 'Ärendet är sparat.' : '' }}</p>

        <section aria-labelledby="reply-heading" class="mt-8">
          <h2 id="reply-heading" class="font-semibold">Svar till användaren</h2>
          @if (t.repliedAt) {
            <p class="text-sm text-gray-700">Senast skickat {{ t.repliedAt | date: 'yyyy-MM-dd HH:mm' }}</p>
          }

          <form (ngSubmit)="sendReply()" class="mt-2">
            <label for="reply" class="block text-sm font-medium">Svar</label>
            <textarea id="reply" name="reply" required maxlength="4000" rows="5" [(ngModel)]="replyText"
                      class="mt-1 w-full rounded border bg-white p-2"></textarea>
            <div class="mt-2 flex flex-wrap gap-3">
              <button type="button" (click)="suggestReply()" [disabled]="loadingReply()"
                      class="rounded border bg-white px-4 py-2 font-medium hover:bg-gray-100 disabled:opacity-50">
                {{ loadingReply() ? 'Hämtar förslag...' : 'Föreslå svar' }}
              </button>
              <button type="submit" class="rounded bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800">
                Skicka svar
              </button>
            </div>
          </form>

          <p role="status" class="mt-2 text-sm text-green-800">{{ replySent() ? 'Svaret är skickat.' : '' }}</p>

          <div aria-live="polite">
            @if (replyError()) {
              <p role="alert" class="mt-2 text-sm text-red-700">{{ replyError() }}</p>
            }
            @if (suggestion(); as r) {
              <h3 class="mt-4 text-sm font-semibold">Källor för AI:ns förslag</h3>
              @for (source of r.sources; track source.id) {
                <details class="mt-1 rounded border bg-white p-2 text-sm">
                  <summary class="cursor-pointer">{{ source.title }}</summary>
                  <p class="mt-2">{{ source.content }}</p>
                </details>
              } @empty {
                <p class="text-sm text-gray-700">Förslaget bygger inte på någon artikel i kunskapsbasen.</p>
              }
            }
          </div>
        </section>
      } @else {
        <p class="mt-4">Kategori: {{ categories[t.category] }}, prioritet: {{ priorities[t.priority] }}, status: {{ statuses[t.status] }}</p>

        <section aria-labelledby="answer-heading" class="mt-6">
          <h2 id="answer-heading" class="font-semibold">Svar från handläggaren</h2>
          @if (t.reply) {
            <p class="mt-2 whitespace-pre-line rounded border bg-white p-4">{{ t.reply }}</p>
            <p class="text-sm text-gray-700">{{ t.repliedAt | date: 'yyyy-MM-dd HH:mm' }}</p>
          } @else {
            <p class="mt-2">Inget svar ännu.</p>
          }
        </section>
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
  suggestion = signal<SuggestedReply | null>(null);
  replyText = '';
  replySent = signal(false);
  loadingReply = signal(false);
  replyError = signal('');

  ngOnInit() {
    this.load();
  }

  load() {
    this.http.get<Ticket>(`/api/tickets/${this.id()}`).subscribe((t) => {
      this.ticket.set(t);
      this.form = { category: t.category, priority: t.priority, status: t.status };
      this.replyText ||= t.reply ?? '';
    });
  }

  suggestReply() {
    this.loadingReply.set(true);
    this.replyError.set('');
    this.http.post<SuggestedReply>(`/api/tickets/${this.id()}/suggested-reply`, {}).subscribe({
      next: (r) => {
        // Förslaget hamnar i textfältet, så att handläggaren kan ändra det innan det skickas.
        this.suggestion.set(r);
        this.replyText = r.reply;
        this.loadingReply.set(false);
      },
      error: () => {
        this.replyError.set('Inget svarsförslag kunde hämtas just nu. Försök igen senare.');
        this.loadingReply.set(false);
      },
    });
  }

  sendReply() {
    this.replyError.set('');
    this.http.post(`/api/tickets/${this.id()}/reply`, { text: this.replyText }).subscribe({
      next: () => {
        this.replySent.set(true);
        this.load();
      },
      error: () => this.replyError.set('Svaret kunde inte skickas. Skriv ett svar och försök igen.'),
    });
  }

  save() {
    this.http.put(`/api/tickets/${this.id()}`, this.form).subscribe(() => {
      this.saved.set(true);
      this.load();
    });
  }
}
