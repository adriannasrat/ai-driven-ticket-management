import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <div class="grid min-h-screen lg:grid-cols-[5fr_6fr]">
      <section class="flex flex-col justify-between gap-10 bg-brand px-6 py-8 text-white sm:px-12 lg:py-12">
        <p class="flex items-center gap-3 text-lg font-semibold">
          <span class="grid size-9 place-items-center rounded-lg bg-white text-brand" aria-hidden="true">F</span>
          Felanmälan
        </p>
        <div class="max-w-md">
          <p class="text-3xl leading-tight font-semibold sm:text-4xl">Felanmälan där AI sorterar ärendena och skriver utkast till svaren.</p>
          <p class="mt-4 text-white">Hyresgäster beskriver felet med egna ord. AI föreslår kategori, prioritet och ett svar med källor, och en handläggare godkänner innan något skickas.</p>
        </div>
        <p class="hidden text-sm text-white lg:block">Demo av AI-driven felanmälan med RAG. Ärenden och konton är fiktiva.</p>
      </section>

      <div class="flex items-center justify-center px-6 py-12">
        <form (ngSubmit)="submit()" class="w-full max-w-sm space-y-5">
          <h1 class="text-2xl font-semibold">Logga in</h1>

          <div>
            <label for="email" class="label">E-post</label>
            <input id="email" name="email" type="email" autocomplete="username" required
                   [(ngModel)]="email" class="field" />
          </div>

          <div>
            <label for="password" class="label">Lösenord</label>
            <input id="password" name="password" type="password" autocomplete="current-password" required
                   [(ngModel)]="password" class="field" />
          </div>

          @if (error()) {
            <p role="alert" class="text-sm text-urgent">{{ error() }}</p>
          }

          <button type="submit" class="btn-primary w-full">Logga in</button>

          <div class="rounded-lg bg-brand-tint p-4 text-sm">
            <p class="font-medium">Testkonton</p>
            <p class="mt-1 text-muted">user@, agent@ eller admin@example.com med lösenordet Password123!</p>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  error = signal('');

  async submit() {
    try {
      await this.auth.login(this.email, this.password);
      this.router.navigateByUrl('/');
    } catch {
      this.error.set('Fel e-post eller lösenord.');
    }
  }
}
