import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface CurrentUser {
  token: string;
  email: string;
  roles: string[];
}

const storageKey = 'user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  readonly user = signal<CurrentUser | null>(JSON.parse(localStorage.getItem(storageKey) ?? 'null'));
  readonly isAgent = computed(() => this.user()?.roles.some((r) => r === 'Agent' || r === 'Admin') ?? false);

  async login(email: string, password: string) {
    const user = await firstValueFrom(this.http.post<CurrentUser>('/api/auth/login', { email, password }));
    localStorage.setItem(storageKey, JSON.stringify(user));
    this.user.set(user);
  }

  logout() {
    localStorage.removeItem(storageKey);
    this.user.set(null);
  }
}
