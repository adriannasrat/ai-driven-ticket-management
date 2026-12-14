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
    <h1 class="mb-4 text-2xl font-semibold">Översikt</h1>

    @if (data(); as d) {
      <div class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <div class="rounded border bg-white p-4">
          <p class="text-sm text-gray-700">Ärenden totalt</p>
          <p class="text-3xl font-semibold">{{ d.total }}</p>
        </div>
        <div class="rounded border bg-white p-4">
          <p class="text-sm text-gray-700">Median svarstid</p>
          <p class="text-3xl font-semibold">{{ formatHours(d.medianResponseHours) }}</p>
          <p class="text-sm text-gray-700">Medel {{ formatHours(d.averageResponseHours) }}</p>
        </div>
        <div class="rounded border bg-white p-4">
          <p class="text-sm text-gray-700">AI hade rätt kategori</p>
          <p class="text-3xl font-semibold">{{ percent(d.aiAccuracy.categoryCorrect) }}</p>
          <p class="text-sm text-gray-700">{{ d.aiAccuracy.categoryCorrect }} av {{ d.aiAccuracy.reviewed }}</p>
        </div>
        <div class="rounded border bg-white p-4">
          <p class="text-sm text-gray-700">AI hade rätt prioritet</p>
          <p class="text-3xl font-semibold">{{ percent(d.aiAccuracy.priorityCorrect) }}</p>
          <p class="text-sm text-gray-700">{{ d.aiAccuracy.priorityCorrect }} av {{ d.aiAccuracy.reviewed }}</p>
        </div>
        <div class="rounded border bg-white p-4">
          <p class="text-sm text-gray-700">AI-svar skickade oförändrade</p>
          <p class="text-3xl font-semibold">{{ share(d.replies.fromAiUnchanged, d.replies.fromAi) }}</p>
          <p class="text-sm text-gray-700">{{ d.replies.fromAiUnchanged }} av {{ d.replies.fromAi }}</p>
        </div>
      </div>

      <p class="mt-2 text-sm text-gray-700">
        Svarstid är tiden från att ärendet skapades tills en handläggare granskade det.
        AI-träffsäkerheten räknas på granskade ärenden som hade ett AI-förslag.
        Både kategori och prioritet var rätt i {{ percent(d.aiAccuracy.bothCorrect) }} av fallen.
        Av {{ d.replies.sent }} skickade svar utgick {{ d.replies.fromAi }} från ett AI-förslag.
      </p>

      <div class="mt-6 grid gap-6 md:grid-cols-2">
        @for (chart of charts(); track chart.title) {
          <table class="w-full border bg-white text-left text-sm">
            <caption class="p-2 text-left font-semibold">{{ chart.title }}</caption>
            <thead class="sr-only">
              <tr><th scope="col">{{ chart.column }}</th><th scope="col">Antal</th></tr>
            </thead>
            <tbody>
              @for (bar of chart.bars; track bar.label) {
                <tr class="border-t" [title]="bar.label + ': ' + bar.count + ' ärenden'">
                  <th scope="row" class="w-28 p-2 font-normal">{{ bar.label }}</th>
                  <td class="p-2">
                    <div class="flex items-center gap-2">
                      <div class="h-4 rounded-r bg-blue-600" [style.width.%]="bar.width" aria-hidden="true"></div>
                      <span>{{ bar.count }}</span>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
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
