import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, expand, forkJoin, map, of, reduce, shareReplay, tap, EMPTY } from 'rxjs';
import { API, CATALOG_PAGE_LIMIT } from '../../environments/environment';
import {
  IProduct,
  ProductListResponse,
  ProductListResult,
  ProductQuery,
  SingleProductResponse,
  unwrapProductListResponse,
  unwrapSingleProductResponse,
} from '../models/iproduct';
import { ProductPage, ProductRepository } from './product-repository';
import { filterAndSortProducts } from './product-query';

@Injectable()
export class HttpProductRepository implements ProductRepository {
  private readonly http = inject(HttpClient);
  private catalogCache$: Observable<IProduct[]> | null = null;
  private cachedItems: IProduct[] | null = null;
  private readonly countCache = new Map<string, Observable<number>>();

  list(query?: ProductQuery): Observable<ProductListResult> {
    if (!this.hasServerFilters(query)) {
      return this.fetchFullCatalog().pipe(
        map((items) => {
          const ordered = filterAndSortProducts(items, query);
          return { products: ordered, total: ordered.length };
        }),
      );
    }

    const limit = query?.limit ?? CATALOG_PAGE_LIMIT;
    return this.fetchAllPages(query, limit).pipe(
      map((products) => ({ products, total: products.length })),
    );
  }

  /**
   * One page straight from the API's own paging (limit/page), plus how many
   * products match the query so the shop can draw the page numbers.
   */
  paged(query: ProductQuery, page: number, limit: number): Observable<ProductPage> {
    return forkJoin({
      current: this.fetchPage(query, page, limit),
      total: this.countMatching(query),
    }).pipe(
      map(({ current, total }) => ({
        products: current.products,
        total,
        page,
        limit,
      })),
    );
  }

  getBySlug(key: string): Observable<IProduct> {
    const trimmed = key.trim();
    if (this.cachedItems) {
      const hit = this.cachedItems.find((p) => p.slug === trimmed || p.id === trimmed);
      if (hit) {
        return of(hit);
      }
    }

    return this.http
      .get<SingleProductResponse>(`${API.baseUrl}${API.products.bySlug(trimmed)}`)
      .pipe(
        map((res) => {
          const product = unwrapSingleProductResponse(res);
          if (!product) {
            throw { status: 404, error: { status: 'fail', message: 'IProduct not found' } };
          }
          return product;
        }),
      );
  }

  private hasServerFilters(query?: ProductQuery): boolean {
    if (!query) {
      return false;
    }
    return Boolean(
      query.search?.trim() ||
        query.category?.trim() ||
        (query.priceGte !== null && query.priceGte !== undefined) ||
        (query.priceLte !== null && query.priceLte !== undefined) ||
        (query.sort && query.sort.trim() !== '-createdAt'),
    );
  }

  private countMatching(query: ProductQuery | undefined): Observable<number> {
    const key = JSON.stringify(query ?? {});
    const cached = this.countCache.get(key);
    if (cached) {
      return cached;
    }
    const request$ = this.fetchAllPages(query, CATALOG_PAGE_LIMIT).pipe(
      map((items) => items.length),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.countCache.set(key, request$);
    return request$;
  }

  private fetchFullCatalog(): Observable<IProduct[]> {
    if (!this.catalogCache$) {
      this.catalogCache$ = this.fetchAllPages(undefined, CATALOG_PAGE_LIMIT).pipe(
        tap((items) => {
          this.cachedItems = items;
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.catalogCache$;
  }

  /**
   * Always requests limit=100; if a page returns results === limit, fetches
   * subsequent pages until a shorter page arrives so no items are truncated.
   */
  private fetchAllPages(query: ProductQuery | undefined, limit: number): Observable<IProduct[]> {
    return this.fetchPage(query, 1, limit).pipe(
      expand((pageState) =>
        pageState.rawCount >= limit && pageState.page < 50
          ? this.fetchPage(query, pageState.page + 1, limit)
          : EMPTY,
      ),
      reduce<PageResult, IProduct[]>((acc, pageState) => acc.concat(pageState.products), []),
    );
  }

  private fetchPage(
    query: ProductQuery | undefined,
    page: number,
    limit: number,
  ): Observable<PageResult> {
    let params = new HttpParams().set('limit', String(limit)).set('page', String(page));

    if (query?.search?.trim()) {
      params = params.set('search', query.search.trim());
    }
    if (query?.category?.trim()) {
      params = params.set('category', query.category.trim());
    }
    if (query?.priceGte !== null && query?.priceGte !== undefined && Number.isFinite(query.priceGte)) {
      params = params.set('price[gte]', String(query.priceGte));
    }
    if (query?.priceLte !== null && query?.priceLte !== undefined && Number.isFinite(query.priceLte)) {
      params = params.set('price[lte]', String(query.priceLte));
    }
    if (query?.sort?.trim()) {
      params = params.set('sort', query.sort.trim());
    }

    return this.http
      .get<ProductListResponse>(`${API.baseUrl}${API.products.list}`, { params })
      .pipe(
        map((response) => ({
          page,
          rawCount: typeof response?.results === 'number' ? response.results : (response?.products?.length ?? 0),
          products: unwrapProductListResponse(response),
        })),
      );
  }
}

interface PageResult {
  page: number;
  rawCount: number;
  products: IProduct[];
}
