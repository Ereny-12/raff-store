export const CURRENCY = 'EGP' as const;

export const USE_MOCK = true;

// Customer sign-up and sign-in: true keeps them in the browser (demo), false calls the API.
export const USE_MOCK_AUTH = true;

export const CATALOG_PAGE_LIMIT = 100;

export const DATA_SOURCES = {
  primary: 'http://localhost:3000/api',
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
