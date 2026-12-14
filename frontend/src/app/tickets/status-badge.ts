import { Component, computed, input } from '@angular/core';
import { statuses } from './ticket';

// Färgerna följer ärendets gång: blått för nytt, gult för pågående, grönt för åtgärdat och grått för stängt.
const styles: Record<string, string> = {
  New: 'bg-brand-tint text-brand-dark',
  InProgress: 'bg-[#f4f5d6] text-[#5a5c0a]',
  Resolved: 'bg-[#ddf6e7] text-[#11733a]',
  Closed: 'bg-[#eceef1] text-muted',
};

@Component({
  selector: 'app-status-badge',
  template: `<span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap" [class]="style()">
    <span class="size-1.5 rounded-full bg-current" aria-hidden="true"></span>{{ label() }}
  </span>`,
})
export class StatusBadge {
  readonly status = input.required<string>();
  readonly label = computed(() => statuses[this.status()]);
  readonly style = computed(() => styles[this.status()]);
}
