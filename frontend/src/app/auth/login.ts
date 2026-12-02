import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <form (ngSubmit)="submit()" class="mx-auto mt-12 max-w-sm space-y-4 rounded-lg border bg-white p-6">
      <h1 class="text-xl font-semibold">Logga in</h1>

      <div>
        <label for="email" class="block text-sm font-medium">E-post</label>
        <input id="email" name="email" type="email" autocomplete="username" required
               [(ngModel)]="email" class="mt-1 w-full rounded border p-2" />
      </div>

      <div>
        <label for="password" class="block text-sm font-medium">Lösenord</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required
               [(ngModel)]="password" class="mt-1 w-full rounded border p-2" />
      </div>

      @if (error()) {
        <p role="alert" class="text-sm text-red-700">{{ error() }}</p>
      }

      <button type="submit" class="w-full rounded bg-blue-700 p-2 font-medium text-white hover:bg-blue-800">
        Logga in
      </button>
    </form>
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
