const ActivityLog = require('../models/ActivityLog');

// The real client address, also when the app sits behind a proxy.
function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = (forwarded ? String(forwarded).split(',')[0] : req.ip) || '';
  return raw.replace('::ffff:', '').trim();
}

// Compares the old and new version of a document and returns only what changed.
function diffFields(before, after, fields) {
  const changes = [];
  for (const field of fields) {
    const oldValue = readPath(before, field);
    const newValue = readPath(after, field);
    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      changes.push({ field, from: oldValue, to: newValue });
    }
  }
  return changes;
}

function readPath(source, path) {
  return path.split('.').reduce((value, key) => (value == null ? value : value[key]), source);
}

/**
 * Writes one ActivityLog row per successful admin mutation.
 *
 * A route handler fills res.locals.activity with what it did:
 *   res.locals.activity = { action: 'update', entity: 'product', entityId, label, changes };
 * This middleware saves that object once the response has been sent, and
 * skips it when the request failed. Handlers therefore never write logs by hand.
 */
function activityLogger(action, entity) {
  return function activityLoggerMiddleware(req, res, next) {
    res.on('finish', () => {
      const detail = res.locals.activity;
      if (!detail || res.statusCode >= 400) return;

      ActivityLog.create({
        // The handler can name the actor itself (the login route does, because
        // req.admin does not exist yet at that point); otherwise use the token.
        actor:
          detail.actor ||
          (req.admin
            ? { id: req.admin._id, name: req.admin.name, email: req.admin.email }
            : { name: 'unknown', email: '' }),
        action: detail.action || action,
        entity: detail.entity || entity,
        entityId: detail.entityId || null,
        label: detail.label || '',
        changes: detail.changes || [],
        ip: clientIp(req),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
      }).catch((error) => {
        // A failed log must never break the admin action that already succeeded.
        console.error('[activity] could not save entry:', error.message);
      });
    });

    next();
  };
}

module.exports = { activityLogger, diffFields, clientIp };
