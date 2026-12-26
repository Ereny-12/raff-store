const mongoose = require('mongoose');
const slugify = require('../utils/slugify');

// The same products the storefront shows, now editable from the admin area.
const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: 120 },
    slug: { type: String, unique: true, index: true, lowercase: true, trim: true },
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    category: { type: String, default: 'general', trim: true, lowercase: true, index: true },
    stock: { type: Number, default: 0, min: [0, 'Stock cannot be negative'] },
    image: {
      url: { type: String, default: '', trim: true },
      publicId: { type: String, default: '', trim: true },
    },
    // Soft delete: the row stays in the database, the storefront stops showing it.
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

productSchema.pre('validate', function makeSlug() {
  if (!this.slug && this.name) {
    this.slug = slugify(this.name);
  }
});

module.exports = mongoose.model('Product', productSchema);
