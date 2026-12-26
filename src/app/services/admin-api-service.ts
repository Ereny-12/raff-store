import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from '../../environments/environment';
import {
  ActivityEntry,
  ActivityPage,
  AdminOrder,
  AdminOrderStatus,
  AdminProduct,
  AdminSession,
  AdminStats,
  AdminUser,
  OrderPage,
  ProductInput,
  ProductPage,
} from '../models/iadmin';

const ADMIN_TOKEN_KEY = 'raff.admin.token.v1';

interface LoginResponse {
  status: string;
  token: string;
  admin: AdminUser;
}

interface ProductResponse {
  status: string;
  product: AdminProduct;
}

interface OrderResponse {
  status: string;
  order: AdminOrder;
}

/**
 * Every call to the admin API lives here. The JWT is read from localStorage
 * and sent as "Authorization: Bearer <token>" on every request.
 */
@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API.baseUrl}/admin`;

  login(email: string, password: string): Observable<AdminSession> {
    return this.http
      .post<LoginResponse>(`${this.base}/auth/login`, { email, password })
      .pipe(map((response) => ({ token: response.token, admin: response.admin })));
  }

  me(): Observable<AdminUser> {
    return this.http
      .get<{ status: string; admin: AdminUser }>(`${this.base}/auth/me`, { headers: this.headers() })
      .pipe(map((response) => response.admin));
  }

  stats(): Observable<AdminStats> {
    return this.http
      .get<{ status: string; stats: AdminStats }>(`${this.base}/stats`, { headers: this.headers() })
      .pipe(map((response) => response.stats));
  }

  products(query: {
    search?: string;
    category?: string;
    page?: number;
    limit?: number;
  }): Observable<ProductPage> {
    let params = new HttpParams()
      .set('page', String(query.page ?? 1))
      .set('limit', String(query.limit ?? 20));

    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }
    if (query.category?.trim()) {
      params = params.set('category', query.category.trim());
    }

    return this.http.get<ProductPage>(`${this.base}/products`, {
      headers: this.headers(),
      params,
    });
  }

  createProduct(input: ProductInput): Observable<AdminProduct> {
    return this.http
      .post<ProductResponse>(`${this.base}/products`, input, { headers: this.headers() })
      .pipe(map((response) => response.product));
  }

  updateProduct(id: string, input: Partial<ProductInput>): Observable<AdminProduct> {
    return this.http
      .patch<ProductResponse>(`${this.base}/products/${id}`, input, { headers: this.headers() })
      .pipe(map((response) => response.product));
  }

  deleteProduct(id: string): Observable<void> {
    return this.http
      .delete<{ status: string }>(`${this.base}/products/${id}`, { headers: this.headers() })
      .pipe(map(() => undefined));
  }

  orders(query: {
    status?: AdminOrderStatus | '';
    search?: string;
    page?: number;
    limit?: number;
  }): Observable<OrderPage> {
    let params = new HttpParams()
      .set('page', String(query.page ?? 1))
      .set('limit', String(query.limit ?? 20));

    if (query.status) {
      params = params.set('status', query.status);
    }
    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }

    return this.http.get<OrderPage>(`${this.base}/orders`, { headers: this.headers(), params });
  }

  updateOrderStatus(id: string, status: AdminOrderStatus): Observable<AdminOrder> {
    return this.http
      .patch<OrderResponse>(
        `${this.base}/orders/${id}/status`,
        { status },
        { headers: this.headers() },
      )
      .pipe(map((response) => response.order));
  }

  activity(query: {
    action?: string;
    entity?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Observable<ActivityPage> {
    let params = new HttpParams()
      .set('page', String(query.page ?? 1))
      .set('limit', String(query.limit ?? 25));

    if (query.action) {
      params = params.set('action', query.action);
    }
    if (query.entity) {
      params = params.set('entity', query.entity);
    }
    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }

    return this.http.get<ActivityPage>(`${this.base}/activity-log`, {
      headers: this.headers(),
      params,
    });
  }

  /** Reads the token the admin auth service saved after signing in. */
  private headers(): Record<string, string> {
    let token = '';
    try {
      token = localStorage.getItem(ADMIN_TOKEN_KEY) ?? '';
    } catch {
      token = '';
    }
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}

export { ADMIN_TOKEN_KEY };
