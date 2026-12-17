import { HttpClient } from '@angular/common/http';
import { inject, Injectable, OnDestroy, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';

const storageKey = 'serverWakeMs';
const slowAfter = 1500;
const retryEvery = 3000;
const giveUpAfter = 150_000;

// Gratisservern somnar när den inte används. Den här tjänsten väcker den och räknar ner tills den svarar.
// Servern kan inte säga hur lång tid starten tar, så nedräkningen bygger på förra starten i samma webbläsare.
@Injectable()
export class ServerWake implements OnDestroy {
  private http = inject(HttpClient);
  private timer?: ReturnType<typeof setInterval>;
  private run = 0;

  readonly status = signal<'checking' | 'waking' | 'ready' | 'unavailable'>('checking');
  readonly secondsLeft = signal(0);

  async start() {
    const run = ++this.run;
    const startedAt = Date.now();
    const estimate = Number(localStorage.getItem(storageKey)) || 30_000;
    this.status.set('checking');
    clearInterval(this.timer);

    this.timer = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      this.secondsLeft.set(Math.max(0, Math.ceil((estimate - elapsed) / 1000)));
      // Ett snabbt svar ska inte hinna visa något meddelande.
      if (elapsed > slowAfter) this.status.set('waking');
    }, 500);

    while (run === this.run) {
      const ready = await this.isReady();
      if (run !== this.run) return;

      if (ready) {
        if (this.status() === 'waking') localStorage.setItem(storageKey, String(Date.now() - startedAt));
        return this.stop('ready');
      }
      if (Date.now() - startedAt > giveUpAfter) return this.stop('unavailable');
      await new Promise((resolve) => setTimeout(resolve, retryEvery));
    }
  }

  ngOnDestroy() {
    this.run++;
    clearInterval(this.timer);
  }

  private stop(status: 'ready' | 'unavailable') {
    clearInterval(this.timer);
    this.status.set(status);
  }

  private async isReady() {
    try {
      const health = this.http.get('/health', { responseType: 'text' }).pipe(timeout(30_000));
      return (await firstValueFrom(health)) === 'Healthy';
    } catch {
      return false;
    }
  }
}
