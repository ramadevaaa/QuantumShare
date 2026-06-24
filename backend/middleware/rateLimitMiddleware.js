// Memory-based lightweight rate limiter middleware
const rateLimit = (options = {}) => {
  const windowMs = options.windowMs || 15 * 60 * 1000; // Default: 15 minutes
  const max = options.max || 5; // Default: 5 requests
  const message = options.message || { success: false, error: 'Too many requests. Please try again later.' };
  
  const hits = new Map();
  
  // Cleanup task to prevent memory leaks
  const interval = setInterval(() => {
    const now = Date.now();
    for (const [key, value] of hits.entries()) {
      if (now - value.resetTime > windowMs) {
        hits.delete(key);
      }
    }
  }, 60 * 1000);

  // Unref the timer so it doesn't keep node running if the server shuts down
  if (interval.unref) interval.unref();

  return (req, res, next) => {
    // Get client IP address
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const now = Date.now();
    
    if (!hits.has(ip)) {
      hits.set(ip, { count: 1, resetTime: now + windowMs });
      return next();
    }
    
    const record = hits.get(ip);
    if (now > record.resetTime) {
      record.count = 1;
      record.resetTime = now + windowMs;
      return next();
    }
    
    record.count++;
    if (record.count > max) {
      return res.status(429).json(message);
    }
    
    next();
  };
};

module.exports = { rateLimit };
