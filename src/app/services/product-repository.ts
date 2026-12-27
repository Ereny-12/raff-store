import { Observable } from 'rxjs';
import { InjectionToken } from '@angular/core';
import { IProduct, ProductListResult, ProductQuery } from '../models/iproduct';

export interface ProductPage {
  products: IProduct[];
  /** How many products match the query across every page. */
  total: number;
  page: number;
  limit: number;
}

export interface ProductRepository {
  list(query?: ProductQuery): Observable<ProductListResult>;
  /** One page of products, paged by the API, plus the total for the page numbers. */
  paged(query: ProductQuery, page: number, limit: number): Observable<ProductPage>;
  getBySlug(key: string): Observable<IProduct>;
}

export const PRODUCT_REPOSITORY = new InjectionToken<ProductRepository>('PRODUCT_REPOSITORY');
