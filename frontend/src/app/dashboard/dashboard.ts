import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon, IconName } from '../shared/icon';
import { StatusBadge } from '../tickets/status-badge';
import { categories, priorities, Ticket } from '../tickets/ticket';

interface DashboardData {
  total: number;
  open: number;
  urgentOpen: number;
  perWeek: { weekStart: string; count: number }[];
  byCategory: { key: string; count: number }[];
  averageResponseHours: number | null;
  medianResponseHours: number | null;
  aiAccuracy: { reviewed: number; categoryCorrect: number; priorityCorrect: number; bothCorrect: number };
  replies: { sent: number; fromAi: number; fromAiUnchanged: number };
}

interface Tile {
  label: string;
  value: string;
  detail: string;
  icon: IconName;
  warning?: boolean;
}

// Akuta ärenden först, sedan de som väntat längst.
const priorityOrder = ['Urgent', 'High', 'Medium', 'Low'];

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Icon, StatusBadge],
  template: `
    <h1 class="text-3xl font-semibold">Översikt</h1>
    <p class="mt-1 text-muted">Det som behöver hanteras, och hur väl AI:ns förslag håller.</p>

    @if (data(); as d) {
      <div class="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        @for (tile of tiles(); track tile.label) {
          <div class="panel flex items-start justify-between gap-4">
            <div>
              <p class="text-sm text-muted">{{ tile.label }}</p>
              <p class="mt-1 text-3xl font-semibold" [class.text-urgent]="tile.warning">{{ tile.value }}</p>
              <p class="mt-1 text-sm text-muted">{{ tile.detail }}</p>
            </div>
            <span class="grid size-11 shrink-0 place-items-center rounded-lg"
                  [class]="tile.warning ? 'bg-[#fbe9e9] text-urgent' : 'bg-brand-tint text-brand'">
              <app-icon [name]="tile.icon" />
            </span>
          </div>
        }
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="weeks-heading" class="panel">
          <h2 id="weeks-heading" class="font-semibold">Inkomna ärenden per vecka</h2>
          <p class="text-sm text-muted">De senaste {{ d.perWeek.length }} veckorna</p>

          <table class="sr-only">
            <thead><tr><th scope="col">Vecka</th><th scope="col">Antal ärenden</th></tr></thead>
            <tbody>
              @for (w of weeks(); track w.label) {
                <tr><th scope="row">Vecka {{ w.week }}</th><td>{{ w.count }}</td></tr>
              }
            </tbody>
          </table>

          <div class="mt-6 flex h-52 items-end gap-2 border-b border-line sm:gap-3" aria-hidden="true">
            @for (w of weeks(); track w.label) {
              <div class="flex h-full flex-1 flex-col justify-end" [title]="'Vecka ' + w.week + ': ' + w.count + ' ärenden'">
                <span class="mb-1 text-center text-sm font-medium">{{ w.count }}</span>
                <div class="rounded-t bg-brand" [style.height.%]="w.height"></div>
              </div>
            }
          </div>
          <div class="mt-2 flex gap-2 text-center text-xs text-muted sm:gap-3" aria-hidden="true">
            @for (w of weeks(); track w.label) {
              <span class="flex-1">{{ w.label }}</span>
            }
          </div>
        </section>

        <section aria-labelledby="category-heading" class="panel">
          <h2 id="category-heading" class="font-semibold">Ärenden per kategori</h2>
          <p class="text-sm text-muted">Alla {{ d.total }} ärenden</p>
          <table class="mt-4 w-full text-left text-sm">
            <thead class="sr-only">
              <tr><th scope="col">Kategori</th><th scope="col">Antal</th></tr>
            </thead>
            <tbody>
              @for (bar of categoryBars(); track bar.label) {
                <tr [title]="bar.label + ': ' + bar.count + ' ärenden'">
                  <th scope="row" class="w-28 py-2 pr-3 font-normal">{{ bar.label }}</th>
                  <td class="py-2">
                    <div class="flex items-center gap-3">
                      <div class="h-3 rounded-r bg-brand" [style.width.%]="bar.width" aria-hidden="true"></div>
                      <span class="font-medium">{{ bar.count }}</span>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </section>
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="open-heading" class="panel">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="open-heading" class="font-semibold">Öppna ärenden att hantera</h2>
            <a routerLink="/" class="text-sm text-brand-dark underline underline-offset-4">Visa alla ärenden</a>
          </div>
          <ul class="mt-3 divide-y divide-line">
            @for (t of openTickets(); track t.id) {
              <li class="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                <div class="min-w-0">
                  <a [routerLink]="['/tickets', t.id]" class="font-medium after:absolute after:inset-0 hover:text-brand-dark">{{ t.title }}</a>
                  <p class="text-sm text-muted">
                    {{ categories[t.category] }},
                    <span [class.font-medium]="t.priority === 'Urgent'" [class.text-urgent]="t.priority === 'Urgent'">prioritet {{ priorities[t.priority].toLowerCase() }}</span>
                  </p>
                </div>
                <app-status-badge [status]="t.status" />
              </li>
            } @empty {
              <li class="py-6 text-center text-muted">Inga öppna ärenden. Allt är hanterat.</li>
            }
          </ul>
        </section>

        <section aria-labelledby="ai-heading" class="panel">
          <h2 id="ai-heading" class="flex items-center gap-2 font-semibold"><app-icon name="ai" />AI-förslag som stod sig</h2>
          <div class="mt-4 space-y-5">
            @for (m of metrics(); track m.label) {
              <div>
                <div class="flex items-baseline justify-between gap-2">
                  <p class="text-sm">{{ m.label }}</p>
                  <p class="font-semibold whitespace-nowrap">{{ share(m.part, m.total) }}</p>
                </div>
                <div class="mt-1.5 h-2 rounded-full bg-brand-tint" aria-hidden="true">
                  <div class="h-2 rounded-full bg-brand" [style.width.%]="m.total ? (m.part / m.total) * 100 : 0"></div>
                </div>
                <p class="mt-1 text-xs text-muted">{{ m.part }} av {{ m.total }}</p>
              </div>
            }
          </div>
          <p class="mt-5 border-t border-line pt-4 text-sm text-muted">
            Räknas på granskade ärenden med AI-förslag och på skickade svar som utgick från ett förslag.
          </p>
        </section>
      </div>
    }
  `,
})
export class Dashboard {
  private http = inject(HttpClient);

  readonly categories = categories;
  readonly priorities = priorities;

  data = signal<DashboardData | null>(null);
  private tickets = signal<Ticket[]>([]);

  tiles = computed<Tile[]>(() => {
    const d = this.data();
    if (!d) return [];
    return [
      { label: 'Öppna ärenden', value: `${d.open}`, detail: `av ${d.total} totalt`, icon: 'tickets' },
      { label: 'Akuta och öppna', value: `${d.urgentOpen}`, detail: d.urgentOpen ? 'Hanteras först' : 'Inga just nu', icon: 'alert', warning: d.urgentOpen > 0 },
      { label: 'Median svarstid', value: this.formatHours(d.medianResponseHours), detail: `Medel ${this.formatHours(d.averageResponseHours)}`, icon: 'clock' },
      { label: 'AI rätt kategori', value: this.share(d.aiAccuracy.categoryCorrect, d.aiAccuracy.reviewed), detail: `${d.aiAccuracy.categoryCorrect} av ${d.aiAccuracy.reviewed} granskade`, icon: 'ai' },
    ];
  });

  // Staplarnas höjd räknas mot veckan med flest ärenden, så att den högsta fyller diagrammet.
  weeks = computed(() => {
    const perWeek = this.data()?.perWeek ?? [];
    const max = Math.max(1, ...perWeek.map((w) => w.count));
    return perWeek.map((w) => {
      const week = isoWeek(new Date(w.weekStart));
      return { label: `v. ${week}`, week, count: w.count, height: (w.count / max) * 85 };
    });
  });

  categoryBars = computed(() => {
    const items = (this.data()?.byCategory ?? [])
      .map((c) => ({ label: categories[c.key], count: c.count }))
      .sort((a, b) => b.count - a.count);
    const max = Math.max(1, ...items.map((i) => i.count));
    return items.map((i) => ({ ...i, width: (i.count / max) * 85 }));
  });

  openTickets = computed(() =>
    this.tickets()
      .filter((t) => t.status === 'New' || t.status === 'InProgress')
      .sort((a, b) => priorityOrder.indexOf(a.priority) - priorityOrder.indexOf(b.priority) || a.createdAt.localeCompare(b.createdAt))
      .slice(0, 5),
  );

  metrics = computed(() => {
    const d = this.data();
    if (!d) return [];
    return [
      { label: 'Rätt kategori', part: d.aiAccuracy.categoryCorrect, total: d.aiAccuracy.reviewed },
      { label: 'Rätt prioritet', part: d.aiAccuracy.priorityCorrect, total: d.aiAccuracy.reviewed },
      { label: 'Svar utan ändring', part: d.replies.fromAiUnchanged, total: d.replies.fromAi },
    ];
  });

  constructor() {
    this.http.get<DashboardData>('/api/dashboard').subscribe((d) => this.data.set(d));
    this.http.get<Ticket[]>('/api/tickets').subscribe((t) => this.tickets.set(t));
  }

  share(part: number, total: number) {
    return total ? `${Math.round((part / total) * 100)} %` : '–';
  }

  formatHours(hours: number | null) {
    if (hours === null) return '–';
    return hours < 1 ? `${Math.round(hours * 60)} min` : `${hours.toFixed(1).replace('.', ',')} h`;
  }
}

// Veckonummer enligt ISO 8601, som används i Sverige.
function isoWeek(date: Date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}
