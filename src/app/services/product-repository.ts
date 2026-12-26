import { Observable } from 'rxjs';
import { InjectionToken } from '@angular/core';
import { IProduct, ProductListResult, ProductQuery } from '../models/iproduct';

export interface ProductRepository {
  list(query?: ProductQuery): Observable<ProductListResult>;
  getBySlug(key: string): Observable<IProduct>;
}

export const PRODUCT_REPOSITORY = new InjectionToken<ProductRepository>('PRODUCT_REPOSITORY');
