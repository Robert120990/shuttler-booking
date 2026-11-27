/**
 * Input sanitization helpers to guard against XSS, script injection, and payload flooding.
 */

// Regex patterns to strip malicious script tags and inline handlers
const SCRIPT_REGEX = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
const HTML_TAGS_REGEX = /<[^>]*>/g;
const JS_PROTOCOL_REGEX = /javascript\s*:/gi;
const DANGEROUS_ATTRIBUTES_REGEX = /\bon\w+\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi;

/**
 * Strips script tags, javascript: pseudo-protocols and dangerous event handlers from a string.
 */
export function sanitizeString(val) {
  if (typeof val !== 'string') return val;
  return val
    .replace(SCRIPT_REGEX, '')
    .replace(JS_PROTOCOL_REGEX, '')
    .replace(DANGEROUS_ATTRIBUTES_REGEX, '')
    .trim();
}

/**
 * Strips all HTML tags entirely for plain text fields (names, phones, descriptions where no HTML is allowed).
 */
export function stripHtml(val) {
  if (typeof val !== 'string') return val;
  return val
    .replace(HTML_TAGS_REGEX, '')
    .replace(JS_PROTOCOL_REGEX, '')
    .replace(DANGEROUS_ATTRIBUTES_REGEX, '')
    .trim();
}

/**
 * Validates standard email address format and length.
 */
export function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  // RFC 5322 compliant simplified email regex
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return emailRegex.test(trimmed);
}

/**
 * Validates phone numbers (allows digits, spaces, plus sign, hyphens, parentheses).
 */
export function isValidPhone(phone) {
  if (!phone) return true; // optional
  if (typeof phone !== 'string') return false;
  const trimmed = phone.trim();
  if (trimmed.length > 30) return false;
  return /^[+0-9\s().-]{6,30}$/.test(trimmed);
}

/**
 * Express middleware that recursively sanitizes string fields in req.body and req.query.
 */
export function sanitizeRequestBody(req, res, next) {
  const sanitizeObject = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        obj[key] = sanitizeString(value);
      } else if (typeof value === 'object' && value !== null) {
        sanitizeObject(value);
      }
    }
    return obj;
  };

  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    sanitizeObject(req.query);
  }
  next();
}
