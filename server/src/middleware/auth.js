import jwt from 'jsonwebtoken';
import { prepare } from '../db.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'shuttler_secret_jwt_token_2026_change_in_production';

/**
 * Middleware that validates the JWT authentication token from the Authorization header.
 * Attaches decoded user payload (userId, role) to req.user.
 */
export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Acceso no autorizado: Token de autenticación requerido.' });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Acceso no autorizado: Token no proporcionado.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check if user still exists in database
    const user = await prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(decoded.userId);
    if (!user) {
      return res.status(401).json({ error: 'Sesión inválida: El usuario no existe.' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Tu sesión ha expirado. Por favor inicia sesión nuevamente.' });
    }
    return res.status(401).json({ error: 'Token de autenticación inválido o alterado.' });
  }
}

/**
 * Middleware that requires the authenticated user to have the 'admin' role.
 */
export async function requireAdmin(req, res, next) {
  await requireAuth(req, res, () => {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Acceso denegado: Se requieren permisos de administrador.' });
    }
    next();
  });
}
