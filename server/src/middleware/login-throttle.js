// Very small in-memory guard against password guessing.
// After `maxAttempts` failures the same IP has to wait `windowMs`.
const attempts = new Map();

function loginThrottle({ windowMs = 15 * 60 * 1000, maxAttempts = 10 } = {}) {
  return function loginThrottleMiddleware(req, res, next) {
    const key = (req.ip || 'unknown').replace('::ffff:', '');
    const now = Date.now();
    const record = attempts.get(key);

    if (record && now - record.firstAt > windowMs) {
      attempts.delete(key);
    }

    const current = attempts.get(key);
    if (current && current.count >= maxAttempts) {
      const minutesLeft = Math.ceil((windowMs - (now - current.firstAt)) / 60000);
      return res.status(429).json({
        status: 'fail',
        message: `Too many attempts. Try again in ${minutesLeft} minute(s).`,
      });
    }

    res.on('finish', () => {
      if (res.statusCode === 401) {
        const entry = attempts.get(key) || { count: 0, firstAt: now };
        entry.count += 1;
        attempts.set(key, entry);
      } else if (res.statusCode === 200) {
        attempts.delete(key);
      }
    });

    return next();
  };
}

module.exports = loginThrottle;
