export const CURRENCY = 'EGP' as const;

// The catalogue and the orders stay on the in-browser demo data.
export const USE_MOCK = true;

// Customer sign-up and sign-in go to the live API on Render.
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
