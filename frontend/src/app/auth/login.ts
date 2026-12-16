import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

// Testkontona skapas av appen själv och finns bara för att visa demon. Lösenordet står även i README.
const demoPassword = 'Password123!';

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
        <div class="w-full max-w-sm">
          <h1 class="text-2xl font-semibold">Testa appen</h1>
          <p class="mt-1 text-muted">Välj en roll så loggas du in direkt med ett testkonto.</p>

          <div class="mt-6 space-y-3">
            @for (account of demoAccounts; track account.email) {
              <button type="button" (click)="loginAs(account.email)" [disabled]="busy()"
                      class="w-full rounded-xl border border-line bg-white p-4 text-left hover:border-brand hover:bg-brand-tint disabled:opacity-50">
                <span class="block font-semibold text-brand-dark">Logga in som {{ account.role }}</span>
                <span class="mt-1 block text-sm text-muted">{{ account.description }}</span>
              </button>
            }
          </div>

          @if (error()) {
            <p role="alert" class="mt-4 text-sm text-urgent">{{ error() }}</p>
          }

          <form (ngSubmit)="submit()" class="mt-10 space-y-4 border-t border-line pt-6">
            <h2 class="font-semibold">Logga in med e-post</h2>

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

            <button type="submit" [disabled]="busy()" class="btn-secondary w-full">Logga in</button>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly demoAccounts = [
    { role: 'hyresgäst', email: 'user@example.com', description: 'Anmäl ett fel och läs svaren i inkorgen.' },
    { role: 'handläggare', email: 'agent@example.com', description: 'Granska AI:ns förslag, svara och se översikten.' },
  ];

  email = '';
  password = '';
  error = signal('');
  busy = signal(false);

  submit() {
    return this.login(this.email, this.password, 'Fel e-post eller lösenord.');
  }

  loginAs(email: string) {
    return this.login(email, demoPassword, 'Testkontot kunde inte logga in. Appen kan behöva en minut för att vakna, försök igen.');
  }

  private async login(email: string, password: string, failure: string) {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.login(email, password);
      this.router.navigateByUrl('/');
    } catch {
      this.error.set(failure);
    } finally {
      this.busy.set(false);
    }
  }
}
