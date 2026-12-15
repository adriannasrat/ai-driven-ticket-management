import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Ticket } from '../tickets/ticket';

// Håller reda på användarens svar från handläggare, så att inkorgen och dess siffra visar samma sak överallt.
@Injectable({ providedIn: 'root' })
export class InboxService {
  private http = inject(HttpClient);

  // Användare ser bara sina egna ärenden, så det räcker att hämta listan och plocka ut de som har svar.
  readonly replies = signal<Ticket[]>([]);
  readonly unreadCount = computed(() => this.replies().filter((t) => t.hasUnreadReply).length);

  refresh() {
    this.http.get<Ticket[]>('/api/tickets').subscribe((tickets) =>
      this.replies.set(
        tickets
          .filter((t) => t.reply)
          .sort((a, b) => Number(b.hasUnreadReply) - Number(a.hasUnreadReply) || b.repliedAt!.localeCompare(a.repliedAt!)),
      ),
    );
  }
}
