import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { categories, statuses } from '../tickets/ticket';

interface Count {
  key: string;
  count: number;
}

interface DashboardData {
  total: number;
  byStatus: Count[];
  byCategory: Count[];
  averageResponseHours: number | null;
  medianResponseHours: number | null;
  aiAccuracy: { reviewed: number; categoryCorrect: number; priorityCorrect: number; bothCorrect: number };
  replies: { sent: number; fromAi: number; fromAiUnchanged: number };
}

interface Bar {
  label: string;
  count: number;
  width: number;
}

@Component({
  selector: 'app-dashboard',
  template: `
    <h1 class="text-3xl font-semibold">Översikt</h1>
    <p class="mt-1 text-muted">Hur ärendena går och hur väl AI:ns förslag håller.</p>

    @if (data(); as d) {
      <div class="mt-8 grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <section aria-labelledby="volume-heading" class="panel">
          <h2 id="volume-heading" class="font-semibold">Ärenden</h2>
          <p class="mt-4 text-5xl font-semibold text-brand">{{ d.total }}</p>
          <p class="text-sm text-muted">anmälda totalt</p>
          <dl class="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-4">
            <div><dt class="text-sm text-muted">Median svarstid</dt><dd class="text-xl font-semibold">{{ formatHours(d.medianResponseHours) }}</dd></div>
            <div><dt class="text-sm text-muted">Medel svarstid</dt><dd class="text-xl font-semibold">{{ formatHours(d.averageResponseHours) }}</dd></div>
          </dl>
          <p class="mt-4 text-sm text-muted">Svarstid är tiden från anmälan tills en handläggare granskade ärendet.</p>
        </section>

        <section aria-labelledby="ai-heading" class="panel">
          <h2 id="ai-heading" class="font-semibold">AI-förslag som stod sig</h2>
          <div class="mt-4 grid gap-6 sm:grid-cols-3">
            @for (m of metrics(); track m.label) {
              <div>
                <p class="text-sm text-muted">{{ m.label }}</p>
                <p class="mt-1 text-3xl font-semibold">{{ share(m.part, m.total) }}</p>
                <div class="mt-2 h-2 rounded-full bg-brand-tint" aria-hidden="true">
                  <div class="h-2 rounded-full bg-brand" [style.width.%]="m.total ? (m.part / m.total) * 100 : 0"></div>
                </div>
                <p class="mt-2 text-sm text-muted">{{ m.part }} av {{ m.total }}</p>
              </div>
            }
          </div>
          <p class="mt-6 border-t border-line pt-4 text-sm text-muted">
            Kategori och prioritet räknas på granskade ärenden som hade ett AI-förslag. Båda var rätt i {{ percent(d.aiAccuracy.bothCorrect) }} av fallen.
            Av {{ d.replies.sent }} skickade svar utgick {{ d.replies.fromAi }} från ett AI-förslag.
          </p>
        </section>
      </div>

      <div class="mt-6 grid gap-6 md:grid-cols-2">
        @for (chart of charts(); track chart.title) {
          <div class="panel">
            <table class="w-full text-left text-sm">
              <caption class="pb-3 text-left text-base font-semibold">{{ chart.title }}</caption>
              <thead class="sr-only">
                <tr><th scope="col">{{ chart.column }}</th><th scope="col">Antal</th></tr>
              </thead>
              <tbody>
                @for (bar of chart.bars; track bar.label) {
                  <tr [title]="bar.label + ': ' + bar.count + ' ärenden'">
                    <th scope="row" class="w-28 py-1.5 pr-3 font-normal">{{ bar.label }}</th>
                    <td class="py-1.5">
                      <div class="flex items-center gap-3">
                        <div class="h-3 rounded-r bg-brand" [style.width.%]="bar.width" aria-hidden="true"></div>
                        <span class="font-medium">{{ bar.count }}</span>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    }
  `,
})
export class Dashboard {
  private http = inject(HttpClient);

  data = signal<DashboardData | null>(null);

  // Status visas i arbetsordning, kategorier sorteras efter antal.
  charts = computed(() => {
    const d = this.data();
    if (!d) return [];
    const statusBars = Object.entries(statuses).map(([key, label]) => ({
      label,
      count: d.byStatus.find((s) => s.key === key)?.count ?? 0,
    }));
    const categoryBars = d.byCategory
      .map((c) => ({ label: categories[c.key], count: c.count }))
      .sort((a, b) => b.count - a.count);
    return [
      { title: 'Ärenden per status', column: 'Status', bars: this.toBars(statusBars) },
      { title: 'Ärenden per kategori', column: 'Kategori', bars: this.toBars(categoryBars) },
    ];
  });

  // AI-måtten visas som andelar med en stapel, så att de går att jämföra med en blick.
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
  }

  percent(correct: number) {
    return this.share(correct, this.data()?.aiAccuracy.reviewed ?? 0);
  }

  share(part: number, total: number) {
    return total ? `${Math.round((part / total) * 100)} %` : '–';
  }

  formatHours(hours: number | null) {
    if (hours === null) return '–';
    return hours < 1 ? `${Math.round(hours * 60)} min` : `${hours.toFixed(1).replace('.', ',')} h`;
  }

  private toBars(items: { label: string; count: number }[]): Bar[] {
    const max = Math.max(1, ...items.map((i) => i.count));
    return items.map((i) => ({ ...i, width: (i.count / max) * 85 }));
  }
}
