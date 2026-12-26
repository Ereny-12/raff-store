// Turns a Mongoose document into the exact JSON shape the Angular admin expects.

function toAdminProduct(doc) {
  if (!doc) return null;
  const raw = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(raw._id),
    name: raw.name,
    slug: raw.slug,
    price: raw.price,
    description: raw.description || '',
    category: raw.category || 'general',
    stock: typeof raw.stock === 'number' ? raw.stock : 0,
    imageUrl: raw.image && raw.image.url ? raw.image.url : '',
    isDeleted: Boolean(raw.isDeleted),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function toAdminOrder(doc) {
  if (!doc) return null;
  const raw = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(raw._id),
    items: (raw.items || []).map((line) => ({
      productId: line.product ? String(line.product) : '',
      name: line.name,
      price: line.price,
      quantity: line.quantity,
    })),
    customer: raw.customer || {},
    subtotal: raw.subtotal,
    status: raw.status,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function toActivityEntry(doc) {
  if (!doc) return null;
  const raw = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(raw._id),
    actor: {
      id: raw.actor && raw.actor.id ? String(raw.actor.id) : '',
      name: (raw.actor && raw.actor.name) || 'unknown',
      email: (raw.actor && raw.actor.email) || '',
    },
    action: raw.action,
    entity: raw.entity,
    entityId: raw.entityId ? String(raw.entityId) : '',
    label: raw.label || '',
    changes: (raw.changes || []).map((change) => ({
      field: change.field,
      from: change.from,
      to: change.to,
    })),
    ip: raw.ip || '',
    createdAt: raw.createdAt,
  };
}

module.exports = { toAdminProduct, toAdminOrder, toActivityEntry };
