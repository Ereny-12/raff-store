import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { IOrder, OrderSubmission } from '../models/iorder';

export interface OrderRepository {
  submit(order: OrderSubmission): Observable<IOrder>;
}

export const ORDER_REPOSITORY = new InjectionToken<OrderRepository>('ORDER_REPOSITORY');
