import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InboxService } from './inbox.service';

@Component({
  selector: 'app-inbox',
  imports: [RouterLink, DatePipe],
  template: `
    <h1 class="text-3xl font-semibold">Inkorg</h1>
    <p class="mt-1 text-muted">
      @if (inbox.unreadCount(); as count) {
        {{ count === 1 ? 'Ett oläst svar' : count + ' olästa svar' }} från handläggare.
      } @else {
        Du har läst alla svar.
      }
    </p>

    <ul class="mt-8 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
      @for (t of inbox.replies(); track t.id) {
        <li class="relative flex gap-4 px-5 py-4 hover:bg-brand-tint/50" [class.bg-brand-tint]="t.hasUnreadReply">
          <span class="mt-2 size-2.5 shrink-0 rounded-full" [class.bg-brand]="t.hasUnreadReply" aria-hidden="true"></span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-baseline justify-between gap-x-4">
              <a [routerLink]="['/tickets', t.id]" class="after:absolute after:inset-0 hover:text-brand-dark"
                 [class.font-semibold]="t.hasUnreadReply" [class.font-medium]="!t.hasUnreadReply">
                {{ t.title }}<span class="sr-only">{{ t.hasUnreadReply ? ', oläst' : '' }}</span>
              </a>
              <time class="text-sm text-muted" [attr.datetime]="t.repliedAt">{{ t.repliedAt | date: 'yyyy-MM-dd HH:mm' }}</time>
            </div>
            <p class="mt-1 line-clamp-2 text-sm text-muted">{{ t.reply }}</p>
          </div>
        </li>
      } @empty {
        <li class="px-5 py-12 text-center">
          <p class="font-medium">Inga svar ännu.</p>
          <p class="mt-1 text-sm text-muted">När en handläggare svarar på något av dina ärenden hamnar svaret här.</p>
        </li>
      }
    </ul>
  `,
})
export class Inbox {
  // Listan uppdateras vid varje sidbyte, se App.
  protected inbox = inject(InboxService);
}
