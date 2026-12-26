export interface RawProductImage {
  url?: string;
  publicId?: string;
}

export interface RawProduct {
  _id: string;
  name: string;
  slug?: string;
  price: number;
  description?: string;
  category?: string;
  stock?: number | null;
  quantity?: number | null;
  image?: string | RawProductImage | null;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface IProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  description: string;
  category: string;
  /** null means available with no displayed stock count; 0 means out of stock. */
  stock: number | null;
  imageUrl: string | null;
  createdAt: string;
}

export interface ProductListResponse {
  status: string;
  results: number;
  products: RawProduct[];
}

export interface SingleProductResponse {
  status: string;
  product: RawProduct;
}

export interface ProductQuery {
  search?: string;
  category?: string;
  priceGte?: number | null;
  priceLte?: number | null;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface ProductListResult {
  products: IProduct[];
  total: number;
}

export interface CategorySummary {
  key: string;
  count: number;
}

export function mapProduct(raw: RawProduct): IProduct | null {
  if (!raw || raw.isDeleted === true || !raw._id) {
    return null;
  }

  const resolvedUrl =
    typeof raw.image === 'string' ? raw.image.trim() : (raw.image?.url?.trim() ?? '');

  const rawStock = raw.stock ?? raw.quantity;
  const stock =
    typeof rawStock === 'number' && Number.isFinite(rawStock) && rawStock >= 0
      ? Math.floor(rawStock)
      : null;

  const category = (raw.category ?? '').trim().toLowerCase() || 'general';
  const slug = (raw.slug ?? '').trim() || raw._id;

  return {
    id: raw._id,
    name: raw.name,
    slug,
    price: raw.price,
    description: raw.description ?? '',
    category,
    stock,
    imageUrl: resolvedUrl.length > 0 ? resolvedUrl : null,
    createdAt: raw.createdAt ?? '',
  };
}

export function unwrapProductListResponse(response: ProductListResponse): IProduct[] {
  const list = Array.isArray(response?.products) ? response.products : [];
  const mapped: IProduct[] = [];
  for (const item of list) {
    const product = mapProduct(item);
    if (product !== null) {
      mapped.push(product);
    }
  }
  return mapped;
}

export function unwrapSingleProductResponse(response: SingleProductResponse): IProduct | null {
  if (!response?.product) {
    return null;
  }
  return mapProduct(response.product);
}
