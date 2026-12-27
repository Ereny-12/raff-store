import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, delay, map, of, throwError } from 'rxjs';
import { CATALOG_PAGE_LIMIT } from '../../environments/environment';
import {
  IProduct,
  ProductListResult,
  ProductQuery,
  RawProduct,
  unwrapProductListResponse,
} from '../models/iproduct';
import { ProductPage, ProductRepository } from './product-repository';
import { filterAndSortProducts } from './product-query';
import rawMockProducts from './products.mock.json';

@Injectable()
export class MockProductRepository implements ProductRepository {
  private readonly items: IProduct[];

  constructor() {
    this.items = unwrapProductListResponse({
      status: 'success',
      results: (rawMockProducts as RawProduct[]).length,
      products: rawMockProducts as RawProduct[],
    });
  }

  list(query?: ProductQuery): Observable<ProductListResult> {
    const filtered = filterAndSortProducts(this.items, query);
    const limit = query?.limit ?? CATALOG_PAGE_LIMIT;
    const requestedPage = query?.page ?? 1;

    // Mimic API pagination merging so mock and HTTP behave identically
    const merged: IProduct[] = [];
    let currentPage = requestedPage;
    while (currentPage <= 50) {
      const start = (currentPage - 1) * limit;
      const slice = filtered.slice(start, start + limit);
      merged.push(...slice);
      if (slice.length < limit) {
        break;
      }
      currentPage += 1;
    }

    return of({ products: merged, total: filtered.length }).pipe(delay(80));
  }

  paged(query: ProductQuery, page: number, limit: number): Observable<ProductPage> {
    const filtered = filterAndSortProducts(this.items, query);
    const start = (page - 1) * limit;
    return of({
      products: filtered.slice(start, start + limit),
      total: filtered.length,
      page,
      limit,
    }).pipe(delay(80));
  }

  getBySlug(key: string): Observable<IProduct> {
    const trimmed = key.trim();
    const match = this.items.find((p) => p.slug === trimmed || p.id === trimmed);
    if (!match) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            statusText: 'Not Found',
            error: { status: 'fail', message: 'IProduct not found' },
          }),
      );
    }
    return of(match).pipe(
      map((p) => ({ ...p })),
      delay(60),
    );
  }

  /** Used by MockOrderRepository to validate and decrement mock stock consistently. */
  getCurrentById(id: string): IProduct | undefined {
    return this.items.find((p) => p.id === id);
  }

  decrementStock(id: string, quantity: number): boolean {
    const target = this.items.find((p) => p.id === id);
    if (!target) {
      return false;
    }
    if (target.stock !== null) {
      if (target.stock < quantity) {
        return false;
      }
      target.stock -= quantity;
    }
    return true;
  }
}
