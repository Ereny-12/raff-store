export interface CartEntry {
  productId: string;
  slug: string;
  quantity: number;
}

export interface OrderLineInput {
  product: string;
  quantity: number;
}

export interface OrderCustomer {
  fullName: string;
  phone: string;
  city?: string;
  address?: string;
  notes?: string;
}

export interface OrderSubmission {
  items: OrderLineInput[];
  customer: OrderCustomer;
}

export interface OrderLine {
  product: string;
  name: string;
  price: number;
  quantity: number;
}

export type OrderStatus = 'pending' | 'confirmed' | 'cancelled';

export interface IOrder {
  _id: string;
  items: OrderLine[];
  customer: OrderCustomer;
  subtotal: number;
  status: OrderStatus;
  createdAt: string;
}

export interface OrderResponse {
  status: string;
  message: string;
  order: IOrder;
}

export interface ApiErrorBody {
  status?: 'fail' | 'error';
  message?: string;
}

export interface NormalizedAppError {
  statusCode: number;
  i18nKey: string;
  conflictProductName?: string;
  conflictProductId?: string;
}
