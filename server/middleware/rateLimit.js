import rateLimit from 'express-rate-limit';

// Rate limiting configurations for different endpoints
const createRateLimit = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      error: message,
      retryAfter: windowMs / 1000 // Convert to seconds for retry-after header
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

// Different rate limits for different user types and endpoints
export const authRateLimit = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  5, // 5 attempts per window
  'Too many authentication attempts. Please try again later.'
);

export const generalRateLimit = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  100, // 100 requests per window
  'Too many requests. Please try again later.'
);

export const uploadRateLimit = createRateLimit(
  60 * 60 * 1000, // 1 hour
  10, // 10 uploads per hour
  'Too many upload attempts. Please try again later.'
);

export const exportRateLimit = createRateLimit(
  5 * 60 * 1000, // 5 minutes
  3, // 3 exports per 5 minutes
  'Too many export requests. Please try again later.'
);

// API Key rate limiting (more restrictive)
export const apiKeyRateLimit = createRateLimit(
  60 * 60 * 1000, // 1 hour
  1000, // 1000 requests per hour
  'API rate limit exceeded. Please check your plan.'
);