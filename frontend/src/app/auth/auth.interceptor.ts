import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

// Skickar med JWT-token på alla anrop till API:t.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).user()?.token;
  return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
};
