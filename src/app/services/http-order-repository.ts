import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from '../../environments/environment';
import { IOrder, OrderResponse, OrderSubmission } from '../models/iorder';
import { OrderRepository } from './order-repository';

@Injectable()
export class HttpOrderRepository implements OrderRepository {
  private readonly http = inject(HttpClient);

  submit(order: OrderSubmission): Observable<IOrder> {
    const payload: OrderSubmission = {
      items: order.items.map((line) => ({
        product: line.product,
        quantity: line.quantity,
      })),
      customer: {
        fullName: order.customer.fullName.trim(),
        phone: order.customer.phone.trim(),
        ...(order.customer.city?.trim() ? { city: order.customer.city.trim() } : {}),
        ...(order.customer.address?.trim() ? { address: order.customer.address.trim() } : {}),
        ...(order.customer.notes?.trim() ? { notes: order.customer.notes.trim() } : {}),
      },
    };

    return this.http
      .post<OrderResponse>(`${API.baseUrl}${API.orders.create}`, payload)
      .pipe(map((res) => res.order));
  }
}
