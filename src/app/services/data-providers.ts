// Add a second data source here
import { Provider } from '@angular/core';
import { USE_MOCK, USE_MOCK_AUTH } from '../../environments/environment';
import { AUTH_REPOSITORY } from './auth-repository';
import { HttpAuthRepository } from './http-auth-repository';
import { MockAuthRepository } from './mock-auth-repository';
import { HttpOrderRepository } from './http-order-repository';
import { HttpProductRepository } from './http-product-repository';
import { MockOrderRepository } from './mock-order-repository';
import { MockProductRepository } from './mock-product-repository';
import { ORDER_REPOSITORY } from './order-repository';
import { PRODUCT_REPOSITORY } from './product-repository';

export function provideDataRepositories(): Provider[] {
  return [
    {
      provide: AUTH_REPOSITORY,
      useClass: USE_MOCK_AUTH ? MockAuthRepository : HttpAuthRepository,
    },
    {
      provide: PRODUCT_REPOSITORY,
      useClass: USE_MOCK ? MockProductRepository : HttpProductRepository,
    },
    {
      provide: ORDER_REPOSITORY,
      useClass: USE_MOCK ? MockOrderRepository : HttpOrderRepository,
    },
  ];
}
