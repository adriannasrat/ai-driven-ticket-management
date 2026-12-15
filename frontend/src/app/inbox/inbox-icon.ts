import { Component } from '@angular/core';

// Egen ritad inkorgsikon: en bricka med en svacka i mitten.
@Component({
  selector: 'app-inbox-icon',
  template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
                  stroke-linecap="round" stroke-linejoin="round" class="size-5" aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="3.5" />
    <path d="M3 13.5h4.6l1.3 2.3a1.6 1.6 0 0 0 1.4.8h3.4a1.6 1.6 0 0 0 1.4-.8l1.3-2.3H21" />
  </svg>`,
})
export class InboxIcon {}
