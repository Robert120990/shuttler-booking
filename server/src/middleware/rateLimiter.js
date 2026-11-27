/**
 * In-memory sliding window rate limiter to prevent brute force, DoS, and spam attacks.
 */

class MemoryRateLimiter {
  constructor() {
    this.hits = new Map();
    // Run garbage collection every 5 minutes to avoid memory leaks
    setInterval(() => this.cleanup(), 5 * 60 * 1000).unref();
  }

  getClientIp(req) {
    const cfIp = req.headers['cf-connecting-ip'];
    if (cfIp) {
      return String(cfIp).trim();
    }
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      return String(forwarded).split(',')[0].trim();
    }
    const realIp = req.headers['x-real-ip'];
    if (realIp) {
      return String(realIp).trim();
    }
    return req.ip || req.socket?.remoteAddress || 'unknown';
  }

  limit({ windowMs, max, message, keyPrefix = 'rl' }) {
    return (req, res, next) => {
      const ip = this.getClientIp(req);
      const key = `${keyPrefix}:${ip}`;
      const now = Date.now();

      let clientRecord = this.hits.get(key);
      if (!clientRecord) {
        clientRecord = { timestamps: [] };
        this.hits.set(key, clientRecord);
      }

      // Filter timestamps within the sliding window
      const threshold = now - windowMs;
      clientRecord.timestamps = clientRecord.timestamps.filter((ts) => ts > threshold);

      if (clientRecord.timestamps.length >= max) {
        const oldest = clientRecord.timestamps[0];
        const retryAfterSeconds = Math.ceil((oldest + windowMs - now) / 1000);
        res.setHeader('Retry-After', retryAfterSeconds);
        res.setHeader('X-RateLimit-Limit', max);
        res.setHeader('X-RateLimit-Remaining', 0);
        res.setHeader('X-RateLimit-Reset', Math.ceil((oldest + windowMs) / 1000));

        return res.status(429).json({
          error: message || 'Demasiadas solicitudes. Por favor, intenta de nuevo más tarde.',
          retryAfterSeconds,
        });
      }

      clientRecord.timestamps.push(now);
      res.setHeader('X-RateLimit-Limit', max);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, max - clientRecord.timestamps.length));
      next();
    };
  }

  cleanup() {
    const now = Date.now();
    for (const [key, record] of this.hits.entries()) {
      // 1 hour max retention
      record.timestamps = record.timestamps.filter((ts) => now - ts < 60 * 60 * 1000);
      if (record.timestamps.length === 0) {
        this.hits.delete(key);
      }
    }
  }
}

const limiter = new MemoryRateLimiter();

// 1. Login rate limit: max 10 attempts per 15 minutes per IP
export const loginLimiter = limiter.limit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Demasiados intentos de inicio de sesión. Por motivos de seguridad, tu acceso se ha pausado temporalmente por 15 minutos.',
  keyPrefix: 'login',
});

// 2. Registration rate limit: max 5 accounts per 1 hour per IP
export const registerLimiter = limiter.limit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: 'Has alcanzado el límite de registros permitidos por hora desde esta dirección IP.',
  keyPrefix: 'register',
});

// 3. Public booking creation: max 15 bookings per hour per IP
export const bookingLimiter = limiter.limit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: 'Has superado el límite de reservas permitidas por hora. Si necesitas asistencia personalizada, contáctanos por WhatsApp.',
  keyPrefix: 'booking',
});

// 4. Public review submission: max 5 reviews per hour per IP
export const reviewLimiter = limiter.limit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: 'Has publicado demasiadas reseñas en un período corto. Por favor intenta de nuevo más tarde.',
  keyPrefix: 'review',
});

// 5. Test SMTP sending: max 5 requests per 10 minutes per IP
export const testMailLimiter = limiter.limit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: 'Demasiadas pruebas de correo enviadas. Espera 10 minutos antes de realizar una nueva prueba.',
  keyPrefix: 'test_mail',
});

// 6. Global API shield: max 300 requests per minute per IP
export const globalApiLimiter = limiter.limit({
  windowMs: 60 * 1000,
  max: 300,
  message: 'Demasiadas solicitudes por minuto. Por favor reduce la frecuencia de consultas.',
  keyPrefix: 'global',
});
