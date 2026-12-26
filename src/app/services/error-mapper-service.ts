import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ApiErrorBody, NormalizedAppError } from '../models/iorder';
import { IProduct } from '../models/iproduct';

@Injectable({ providedIn: 'root' })
export class ErrorMapperService {
  /**
   * Maps HTTP errors to translated i18n keys. Never exposes raw server messages
   * or stack traces to the UI.
   */
  map(error: unknown, knownProducts: readonly IProduct[] = []): NormalizedAppError {
    const status = this.extractStatus(error);
    const serverMessage = this.extractMessage(error);

    if (status === 0) {
      return { statusCode: 0, i18nKey: 'errors.network' };
    }
    if (status === 400) {
      return { statusCode: 400, i18nKey: 'errors.validation' };
    }
    if (status === 404) {
      return { statusCode: 404, i18nKey: 'errors.notFound' };
    }
    if (status === 409) {
      const matched = this.matchProductName(serverMessage, knownProducts);
      if (matched) {
        return {
          statusCode: 409,
          i18nKey: 'errors.conflictNamed',
          conflictProductName: matched.name,
          conflictProductId: matched.id,
        };
      }
      return { statusCode: 409, i18nKey: 'errors.conflict' };
    }
    if (status === 429) {
      return { statusCode: 429, i18nKey: 'errors.rateLimit' };
    }
    return { statusCode: status, i18nKey: 'errors.generic' };
  }

  private extractStatus(error: unknown): number {
    if (error instanceof HttpErrorResponse) {
      return error.status;
    }
    if (typeof error === 'object' && error !== null && 'status' in error) {
      const value = (error as { status: unknown }).status;
      if (typeof value === 'number') {
        return value;
      }
    }
    return 500;
  }

  private extractMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as ApiErrorBody | null | undefined;
      if (body && typeof body.message === 'string') {
        return body.message;
      }
    }
    if (typeof error === 'object' && error !== null && 'error' in error) {
      const body = (error as { error: unknown }).error as ApiErrorBody | null | undefined;
      if (body && typeof body.message === 'string') {
        return body.message;
      }
    }
    return '';
  }

  private matchProductName(
    serverMessage: string,
    knownProducts: readonly IProduct[],
  ): IProduct | null {
    if (!serverMessage || !knownProducts.length) {
      return null;
    }
    const lower = serverMessage.toLowerCase();
    for (const product of knownProducts) {
      if (lower.includes(product.name.toLowerCase()) || lower.includes(product.id.toLowerCase())) {
        return product;
      }
    }
    return null;
  }
}
