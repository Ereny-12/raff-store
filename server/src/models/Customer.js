const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// One row per storefront customer: the shopper who signs in on the shop pages.
// Admin accounts live in their own collection so the two never mix.
const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email'],
    },
    // select:false keeps the hash out of every normal query result.
    password: { type: String, required: [true, 'Password is required'], minlength: 8, select: false },
    role: { type: String, enum: ['customer'], default: 'customer' },
    isConfirmed: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Hash the password before it is stored. Runs on create and on password change.
customerSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

customerSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

// The shape the Angular storefront already reads (same as the mock repository).
customerSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    name: this.name,
    email: this.email,
    role: 'user',
    isConfirmed: this.isConfirmed !== false,
  };
};

module.exports = mongoose.model('Customer', customerSchema);
