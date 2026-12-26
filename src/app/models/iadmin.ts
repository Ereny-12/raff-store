/** Shapes returned by the RAFF admin API (server/). */

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  lastLoginAt?: string | null;
}

export interface AdminSession {
  token: string;
  admin: AdminUser;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  description: string;
  category: string;
  stock: number;
  imageUrl: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AdminOrderStatus = 'pending' | 'confirmed' | 'cancelled';

export interface AdminOrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface AdminOrderCustomer {
  fullName: string;
  phone: string;
  city?: string;
  address?: string;
  notes?: string;
}

export interface AdminOrder {
  id: string;
  items: AdminOrderItem[];
  customer: AdminOrderCustomer;
  subtotal: number;
  status: AdminOrderStatus;
  createdAt: string;
  updatedAt: string;
}

export type ActivityAction = 'login' | 'create' | 'update' | 'delete' | 'status-change';
export type ActivityEntity = 'product' | 'order' | 'admin';

export interface ActivityChange {
  field: string;
  from: unknown;
  to: unknown;
}

export interface ActivityEntry {
  id: string;
  actor: { id: string; name: string; email: string };
  action: ActivityAction;
  entity: ActivityEntity;
  entityId: string;
  label: string;
  changes: ActivityChange[];
  ip: string;
  createdAt: string;
}

export interface AdminStats {
  products: number;
  lowStock: number;
  outOfStock: number;
  orders: number;
  pendingOrders: number;
  confirmedOrders: number;
  cancelledOrders: number;
  revenue: number;
  lowStockThreshold: number;
  recentOrders: AdminOrder[];
  recentActivity: ActivityEntry[];
}

export interface Page<T> {
  results: number;
  total: number;
  page: number;
  pages: number;
}

export interface ProductPage extends Page<AdminProduct> {
  products: AdminProduct[];
}

export interface OrderPage extends Page<AdminOrder> {
  orders: AdminOrder[];
}

export interface ActivityPage extends Page<ActivityEntry> {
  entries: ActivityEntry[];
}

export interface ProductInput {
  name: string;
  price: number;
  description: string;
  category: string;
  stock: number;
  imageUrl: string;
}
