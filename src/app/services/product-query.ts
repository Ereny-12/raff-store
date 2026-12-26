import { IProduct, ProductQuery } from '../models/iproduct';

export function filterAndSortProducts(items: readonly IProduct[], query?: ProductQuery): IProduct[] {
  let result = [...items];

  if (query?.category) {
    const target = query.category.trim().toLowerCase();
    result = result.filter((p) => p.category.toLowerCase() === target);
  }

  if (query?.search) {
    const needle = query.search.trim().toLowerCase();
    if (needle.length > 0) {
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(needle) || p.description.toLowerCase().includes(needle),
      );
    }
  }

  if (query?.priceGte !== null && query?.priceGte !== undefined && Number.isFinite(query.priceGte)) {
    const min = query.priceGte;
    result = result.filter((p) => p.price >= min);
  }

  if (query?.priceLte !== null && query?.priceLte !== undefined && Number.isFinite(query.priceLte)) {
    const max = query.priceLte;
    result = result.filter((p) => p.price <= max);
  }

  const sort = query?.sort?.trim() || '-createdAt';
  const desc = sort.startsWith('-');
  const field = desc ? sort.slice(1) : sort;
  const dir = desc ? -1 : 1;

  result.sort((a, b) => {
    switch (field) {
      case 'price':
        return (a.price - b.price) * dir;
      case 'name':
        return a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) * dir;
      case 'createdAt':
        return a.createdAt.localeCompare(b.createdAt) * dir;
      default:
        return a.createdAt.localeCompare(b.createdAt) * -1;
    }
  });

  return result;
}
