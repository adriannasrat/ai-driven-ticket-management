import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-new-ticket',
  imports: [FormsModule, RouterLink],
  template: `
    <h1 class="mb-4 text-2xl font-semibold">Nytt ärende</h1>

    <form (ngSubmit)="submit()" class="max-w-xl space-y-4 rounded-lg border bg-white p-6">
      <div>
        <label for="title" class="block text-sm font-medium">Rubrik</label>
        <input id="title" name="title" required maxlength="200" [(ngModel)]="title"
               class="mt-1 w-full rounded border p-2" />
      </div>

      <div>
        <label for="description" class="block text-sm font-medium">Beskriv problemet</label>
        <textarea id="description" name="description" required maxlength="4000" rows="5"
                  [(ngModel)]="description" class="mt-1 w-full rounded border p-2"></textarea>
      </div>

      @if (error()) {
        <p role="alert" class="text-sm text-red-700">{{ error() }}</p>
      }

      <div class="flex gap-3">
        <button type="submit" class="rounded bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800">
          Skicka
        </button>
        <a routerLink="/" class="px-4 py-2 underline">Avbryt</a>
      </div>
    </form>
  `,
})
export class NewTicket {
  private http = inject(HttpClient);
  private router = inject(Router);

  title = '';
  description = '';
  error = signal('');

  submit() {
    this.http.post('/api/tickets', { title: this.title, description: this.description }).subscribe({
      next: () => this.router.navigateByUrl('/'),
      error: () => this.error.set('Ärendet kunde inte skickas. Fyll i både rubrik och beskrivning.'),
    });
  }
}
