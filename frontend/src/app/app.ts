import { Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './auth/auth.service';
import { InboxIcon } from './inbox/inbox-icon';
import { InboxService } from './inbox/inbox.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, InboxIcon],
  templateUrl: './app.html',
})
export class App {
  protected auth = inject(AuthService);
  private router = inject(Router);
  protected inbox = inject(InboxService);

  // Efter ett sidbyte flyttas fokus till innehållet, så att skärmläsare börjar läsa den nya sidan.
  constructor() {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        setTimeout(() => this.focusMain());
        // Siffran på inkorgen uppdateras vid varje sidbyte, så att nya svar syns utan att ladda om.
        if (this.auth.user() && !this.auth.isAgent()) this.inbox.refresh();
      });
  }

  // Länken "Hoppa till innehållet" kan inte använda #main direkt, eftersom <base href="/"> då skickar till startsidan.
  focusMain() {
    document.getElementById('main')?.focus();
  }

  logout() {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
