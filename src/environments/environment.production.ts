export const CURRENCY = 'EGP' as const;

// The catalogue, the product pages and the checkout all read from the live API on Render.
export const USE_MOCK = false;

// Customer sign-up and sign-in go to the same API.
export const USE_MOCK_AUTH = false;

export const CATALOG_PAGE_LIMIT = 100;

export const DATA_SOURCES = {
  primary: 'https://raff-shop-api.onrender.com/api',
} as const;

export const API = {
  baseUrl: DATA_SOURCES.primary,
  products: {
    list: '/products',
    bySlug: (slug: string) => `/products/${encodeURIComponent(slug)}`,
  },
  orders: {
    create: '/orders',
    byId: (id: string) => `/orders/${encodeURIComponent(id)}`,
  },
} as const;
