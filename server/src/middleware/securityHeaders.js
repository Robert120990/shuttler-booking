/**
 * Security headers middleware to shield Express against clickjacking, MIME-sniffing, and info disclosure.
 */
export function securityHeaders(req, res, next) {
  // Prevent MIME-sniffing attacks
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Prevent UI redressing and clickjacking
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');

  // Enable browser XSS filter
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // Protect referrer privacy on outbound requests
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Cross-Origin-Opener-Policy compatible with third-party payment gateways (PayPal / Wompi)
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');

  // Restrict browser features and sensitive device hardware APIs
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  next();
}
