import { Injectable, inject } from '@angular/core';
import { CURRENCY } from '../../environments/environment';
import { I18nService } from './i18n-service';

@Injectable({ providedIn: 'root' })
export class PriceService {
  private readonly i18n = inject(I18nService);

  private readonly formatters: Record<'en' | 'ar', Intl.NumberFormat> = {
    en: new Intl.NumberFormat('en-EG', {
      style: 'currency',
      currency: CURRENCY,
      numberingSystem: 'latn',
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }),
    ar: new Intl.NumberFormat('ar-EG', {
      style: 'currency',
      currency: CURRENCY,
      numberingSystem: 'latn',
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }),
  };

  format(amount: number): string {
    const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
    return this.formatters[this.i18n.lang()].format(safeAmount);
  }
}
