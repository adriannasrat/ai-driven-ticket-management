import { Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
})
export class App {
  protected auth = inject(AuthService);
  private router = inject(Router);

  // Efter ett sidbyte flyttas fokus till innehållet, så att skärmläsare börjar läsa den nya sidan.
  constructor() {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => setTimeout(() => this.focusMain()));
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
