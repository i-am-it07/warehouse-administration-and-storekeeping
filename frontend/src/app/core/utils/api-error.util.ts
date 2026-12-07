import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorPayload } from '../../models/warehouse.models';

export function extractApiErrorMessage(err: unknown, fallback = 'An unexpected error occurred.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Unable to connect to the backend server. Please verify the Spring Boot API is running.';
    }
    const payload = err.error as ApiErrorPayload | string | null;
    if (payload && typeof payload === 'object') {
      if (payload.message) {
        return payload.message;
      }
      if (payload.fieldErrors) {
        const first = Object.values(payload.fieldErrors)[0];
        if (first) {
          return first;
        }
      }
    }
    if (typeof payload === 'string' && payload.trim().length > 0) {
      return payload;
    }
  }
  return fallback;
}

export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
