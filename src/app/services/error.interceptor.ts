import { HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError(err => {
      const msg = err?.error?.message ?? err?.message ?? 'Unknown error';
      console.error(`[HTTP ${err.status}] ${req.method} ${req.url}:`, msg);
      return throwError(() => err);
    })
  );
};
