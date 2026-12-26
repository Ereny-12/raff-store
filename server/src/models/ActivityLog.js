const mongoose = require('mongoose');

// What changed in an update: field, old value, new value.
const changeSchema = new mongoose.Schema(
  {
    field: { type: String, required: true },
    from: { type: mongoose.Schema.Types.Mixed, default: null },
    to: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false },
);

// One row for every admin action. The server writes this, never the admin by hand.
const activityLogSchema = new mongoose.Schema(
  {
    actor: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
      name: { type: String, default: '' },
      email: { type: String, default: '' },
    },
    action: {
      type: String,
      enum: ['login', 'create', 'update', 'delete', 'status-change'],
      required: true,
      index: true,
    },
    entity: { type: String, enum: ['product', 'order', 'admin'], required: true, index: true },
    entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    label: { type: String, default: '' },
    changes: { type: [changeSchema], default: [] },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activityLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
