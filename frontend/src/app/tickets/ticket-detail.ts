import { DatePipe, KeyValuePipe, NgTemplateOutlet } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { InboxService } from '../inbox/inbox.service';
import { Icon } from '../shared/icon';
import { StatusBadge } from './status-badge';
import { categories, priorities, statuses, SuggestedReply, Ticket } from './ticket';

@Component({
  selector: 'app-ticket-detail',
  imports: [FormsModule, RouterLink, DatePipe, KeyValuePipe, NgTemplateOutlet, StatusBadge, Icon],
  template: `
    <a routerLink="/" class="inline-flex items-center gap-2 text-sm text-muted underline underline-offset-4"><app-icon name="back" />Tillbaka till ärenden</a>

    @if (ticket(); as t) {
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <h1 class="text-3xl font-semibold">{{ t.title }}</h1>
        <app-status-badge [status]="t.status" />
      </div>
      <p class="mt-1 text-sm text-muted">Ärende {{ t.id }}, anmält {{ t.createdAt | date: 'yyyy-MM-dd HH:mm' }} av {{ t.createdBy }}</p>

      <ng-template #description>
        <section aria-labelledby="description-heading" class="panel">
          <h2 id="description-heading" class="font-semibold">Beskrivning</h2>
          <p class="mt-2 whitespace-pre-line">{{ t.description }}</p>
        </section>
      </ng-template>

      @if (auth.isAgent()) {
        <!-- Två rader: ärendet bredvid AI-förslaget, och svaret bredvid granskningen så att de börjar på samma höjd. -->
        <div class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <ng-container [ngTemplateOutlet]="description" />
          <section aria-labelledby="ai-heading" class="rounded-xl bg-brand p-5 text-white">
            <h2 id="ai-heading" class="flex items-center gap-2 font-semibold"><app-icon name="ai" />AI-förslag</h2>
            @if (t.aiCategory && t.aiPriority) {
              <dl class="mt-3 grid grid-cols-2 gap-3">
                <div><dt class="text-sm text-white">Kategori</dt><dd class="font-medium">{{ categories[t.aiCategory] }}</dd></div>
                <div><dt class="text-sm text-white">Prioritet</dt><dd class="font-medium">{{ priorities[t.aiPriority] }}</dd></div>
              </dl>
            } @else {
              <p class="mt-2 text-white">AI:n gav inget förslag för det här ärendet.</p>
            }
            <p class="mt-3 text-sm text-white">
              {{ t.reviewedAt ? 'Granskat ' + (t.reviewedAt | date: 'yyyy-MM-dd HH:mm') : 'Inte granskat än' }}
            </p>
          </section>
          <section aria-labelledby="reply-heading" class="panel">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="reply-heading" class="font-semibold">Svar till användaren</h2>
              @if (t.repliedAt) {
                <p class="text-sm text-muted">Senast skickat {{ t.repliedAt | date: 'yyyy-MM-dd HH:mm' }}</p>
              }
            </div>

            <form (ngSubmit)="sendReply()" class="mt-3">
              <label for="reply" class="label">Svar</label>
              <textarea id="reply" name="reply" required maxlength="4000" rows="6" [(ngModel)]="replyText" class="field"></textarea>
              <div class="mt-3 flex flex-wrap gap-3">
                <button type="button" (click)="suggestReply()" [disabled]="loadingReply()" class="btn-secondary">
                  <app-icon name="ai" />{{ loadingReply() ? 'Hämtar förslag...' : 'Föreslå svar' }}
                </button>
                <button type="submit" class="btn-primary"><app-icon name="send" />Skicka svar</button>
              </div>
            </form>

            <p role="status" class="mt-2 text-sm text-[#11733a]">{{ replySent() ? 'Svaret är skickat.' : '' }}</p>

            <div aria-live="polite">
              @if (replyError()) {
                <p role="alert" class="mt-2 text-sm text-urgent">{{ replyError() }}</p>
              }
              @if (suggestion(); as r) {
                <h3 class="mt-4 text-sm font-semibold">Källor för AI:ns förslag</h3>
                @for (source of r.sources; track source.id) {
                  <details class="mt-2 rounded-lg bg-brand-tint px-3 py-2 text-sm">
                    <summary class="cursor-pointer font-medium">{{ source.title }}</summary>
                    <p class="mt-2 text-muted">{{ source.content }}</p>
                  </details>
                } @empty {
                  <p class="mt-1 text-sm text-muted">Förslaget bygger inte på någon artikel i kunskapsbasen.</p>
                }
              }
            </div>
          </section>
          <form (ngSubmit)="save()" class="panel space-y-4" aria-labelledby="review-heading">
            <h2 id="review-heading" class="font-semibold">Granska</h2>
            <div>
              <label for="category" class="label">Kategori</label>
              <select id="category" name="category" [(ngModel)]="form.category" class="field">
                @for (c of categories | keyvalue: unsorted; track c.key) {
                  <option [value]="c.key">{{ c.value }}</option>
                }
              </select>
            </div>
            <div>
              <label for="priority" class="label">Prioritet</label>
              <select id="priority" name="priority" [(ngModel)]="form.priority" class="field">
                @for (p of priorities | keyvalue: unsorted; track p.key) {
                  <option [value]="p.key">{{ p.value }}</option>
                }
              </select>
            </div>
            <div>
              <label for="status" class="label">Status</label>
              <select id="status" name="status" [(ngModel)]="form.status" class="field">
                @for (s of statuses | keyvalue: unsorted; track s.key) {
                  <option [value]="s.key">{{ s.value }}</option>
                }
              </select>
            </div>
            <button type="submit" class="btn-primary w-full">Spara ärendet</button>
            <p role="status" class="text-sm text-[#11733a]">{{ saved() ? 'Ärendet är sparat.' : '' }}</p>
          </form>
        </div>
      } @else {
        <div class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <div class="space-y-6">
            <ng-container [ngTemplateOutlet]="description" />
            <section aria-labelledby="answer-heading" class="panel" [class.border-brand]="newReply()" [class.ring-1]="newReply()" [class.ring-brand]="newReply()">
              <div class="flex flex-wrap items-center gap-3">
                <h2 id="answer-heading" class="font-semibold">Svar från handläggaren</h2>
                @if (newReply()) {
                  <span class="rounded-full bg-brand px-2.5 py-0.5 text-xs font-medium text-white">Nytt</span>
                }
              </div>
              @if (t.reply) {
                <p class="mt-2 whitespace-pre-line">{{ t.reply }}</p>
                <p class="mt-3 text-sm text-muted">Skickat {{ t.repliedAt | date: 'yyyy-MM-dd HH:mm' }}</p>
              } @else {
                <p class="mt-2 text-muted">Inget svar ännu. Svaret visas här när en handläggare har tittat på ärendet.</p>
              }
            </section>
          </div>
          <section aria-labelledby="facts-heading" class="panel">
            <h2 id="facts-heading" class="font-semibold">Om ärendet</h2>
            <dl class="mt-3 space-y-3">
              <div><dt class="text-sm text-muted">Kategori</dt><dd class="font-medium">{{ categories[t.category] }}</dd></div>
              <div><dt class="text-sm text-muted">Prioritet</dt><dd class="font-medium">{{ priorities[t.priority] }}</dd></div>
              <div><dt class="text-sm text-muted">Status</dt><dd class="mt-1"><app-status-badge [status]="t.status" /></dd></div>
            </dl>
          </section>
        </div>
      }
    }
  `,
})
export class TicketDetail implements OnInit {
  private http = inject(HttpClient);
  protected auth = inject(AuthService);
  private inbox = inject(InboxService);

  readonly id = input.required<string>();
  readonly categories = categories;
  readonly priorities = priorities;
  readonly statuses = statuses;
  readonly unsorted = () => 0;

  ticket = signal<Ticket | null>(null);
  saved = signal(false);
  newReply = signal(false);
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
      // Användaren har nu sett svaret. Markeringen "Nytt" ligger kvar tills sidan lämnas.
      if (!this.auth.isAgent() && t.hasUnreadReply) {
        this.newReply.set(true);
        this.http.post(`/api/tickets/${t.id}/reply/seen`, {}).subscribe(() => this.inbox.refresh());
      }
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
