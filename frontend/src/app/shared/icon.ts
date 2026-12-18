import { Component, input } from '@angular/core';

export type IconName = 'tickets' | 'new' | 'inbox' | 'dashboard' | 'logout' | 'search' | 'send' | 'ai' | 'back' | 'alert' | 'clock';

// Egna enkla ikoner i samma stil: tunna rundade linjer som följer textens färg. De är dekoration,
// så skärmläsare hoppar över dem och läser texten bredvid i stället.
@Component({
  selector: 'app-icon',
  template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
                  stroke-linecap="round" stroke-linejoin="round" class="size-5 shrink-0" aria-hidden="true">
    @switch (name()) {
      @case ('tickets') {
        <path d="M9 6.5h11M9 12h11M9 17.5h11" />
        <circle cx="4.5" cy="6.5" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="17.5" r="1" />
      }
      @case ('new') {
        <rect x="3" y="3" width="18" height="18" rx="3.5" />
        <path d="M12 8v8M8 12h8" />
      }
      @case ('inbox') {
        <rect x="3" y="4" width="18" height="16" rx="3.5" />
        <path d="M3 13.5h4.6l1.3 2.3a1.6 1.6 0 0 0 1.4.8h3.4a1.6 1.6 0 0 0 1.4-.8l1.3-2.3H21" />
      }
      @case ('dashboard') {
        <path d="M4 20h16M7.5 16.5v-5M12 16.5V7.5M16.5 16.5v-8" />
      }
      @case ('logout') {
        <path d="M9.5 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20h3M15 8l4 4-4 4M19 12H9.5" />
      }
      @case ('search') {
        <circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.4-4.4" />
      }
      @case ('send') {
        <path d="M20.5 3.5 10 14M20.5 3.5 14 20.5l-4-6.5-6.5-4z" />
      }
      @case ('ai') {
        <path d="M11 3.5 12.7 8l4.5 1.7-4.5 1.8L11 16l-1.7-4.5L4.8 9.7 9.3 8zM18 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
      }
      @case ('alert') {
        <path d="M10.3 4.3a2 2 0 0 1 3.4 0l7.2 12.4a2 2 0 0 1-1.7 3H4.8a2 2 0 0 1-1.7-3zM12 9.5v4M12 16.8v.2" />
      }
      @case ('clock') {
        <circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" />
      }
      @case ('back') {
        <path d="M10 6.5 4.5 12l5.5 5.5M5 12h14.5" />
      }
    }
  </svg>`,
})
export class Icon {
  readonly name = input.required<IconName>();
}
