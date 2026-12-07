import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const notification = inject(NotificationService);

  const isLoginRequest = req.url.endsWith('/auth/login');
  const token = authService.getToken();

  const authReq = token && !isLoginRequest
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401 && !isLoginRequest) {
          authService.clearSession();
          router.navigate(['/login']);
        } else if (error.status === 403 && !isLoginRequest) {
          notification.error(error.error?.message || 'Access denied. You do not have permission for this action.');
        }
      }
      return throwError(() => error);
    })
  );
};
