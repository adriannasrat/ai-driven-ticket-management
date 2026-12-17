import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-new-ticket',
  imports: [FormsModule, RouterLink, Icon],
  template: `
    <a routerLink="/" class="inline-flex items-center gap-2 text-sm text-muted underline underline-offset-4"><app-icon name="back" />Tillbaka till ärenden</a>
    <h1 class="mt-3 text-3xl font-semibold">Nytt ärende</h1>
    <p class="mt-1 max-w-xl text-muted">Beskriv felet med egna ord. Kategori och prioritet föreslås automatiskt och granskas av en handläggare.</p>

    <form (ngSubmit)="submit()" class="panel mt-8 max-w-2xl space-y-5">
      <div>
        <label for="title" class="label">Rubrik</label>
        <input id="title" name="title" required maxlength="200" [(ngModel)]="title"
               placeholder="Till exempel: Det droppar från taket i badrummet" class="field" />
      </div>

      <div>
        <label for="description" class="label">Beskriv problemet</label>
        <textarea id="description" name="description" required maxlength="4000" rows="6"
                  [(ngModel)]="description" aria-describedby="description-hint" class="field"></textarea>
        <p id="description-hint" class="mt-1 text-sm text-muted">Skriv var felet finns, när det började och om det blir värre.</p>
      </div>

      @if (error()) {
        <p role="alert" class="text-sm text-urgent">{{ error() }}</p>
      }

      <div class="flex flex-wrap gap-3">
        <button type="submit" class="btn-primary"><app-icon name="send" />Skicka ärendet</button>
        <a routerLink="/" class="btn-secondary">Avbryt</a>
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
