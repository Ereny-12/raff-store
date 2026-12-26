import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { IOrder, OrderLine, OrderSubmission } from '../models/iorder';
import { OrderRepository } from './order-repository';
import { MockProductRepository } from './mock-product-repository';
import { PRODUCT_REPOSITORY } from './product-repository';

@Injectable()
export class MockOrderRepository implements OrderRepository {
  private readonly productRepo = inject(PRODUCT_REPOSITORY);

  submit(order: OrderSubmission): Observable<IOrder> {
    const mockProducts =
      this.productRepo instanceof MockProductRepository ? this.productRepo : null;

    if (!mockProducts) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
            error: { status: 'error', message: 'Mock product repository unavailable' },
          }),
      );
    }

    if (!order.items.length) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { status: 'fail', message: 'IOrder must include at least one item' },
          }),
      );
    }

    const lines: OrderLine[] = [];
    for (const input of order.items) {
      const product = mockProducts.getCurrentById(input.product);
      if (!product) {
        return throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              error: { status: 'fail', message: 'Referenced product does not exist' },
            }),
        );
      }
      if (product.stock !== null && input.quantity > product.stock) {
        return throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: {
                status: 'fail',
                message: `Insufficient stock for ${product.name}`,
              },
            }),
        );
      }
      lines.push({
        product: product.id,
        name: product.name,
        price: product.price,
        quantity: input.quantity,
      });
    }

    // Decrement only after every item passes stock validation
    for (const line of lines) {
      mockProducts.decrementStock(line.product, line.quantity);
    }

    const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    const created: IOrder = {
      _id: `MOCK-${Date.now().toString(36).toUpperCase()}`,
      items: lines,
      customer: {
        fullName: order.customer.fullName.trim(),
        phone: order.customer.phone.trim(),
        ...(order.customer.city?.trim() ? { city: order.customer.city.trim() } : {}),
        ...(order.customer.address?.trim() ? { address: order.customer.address.trim() } : {}),
        ...(order.customer.notes?.trim() ? { notes: order.customer.notes.trim() } : {}),
      },
      subtotal,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    return of(created).pipe(delay(280));
  }
}
