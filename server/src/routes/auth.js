import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { prepare } from '../db.js';
import { JWT_SECRET, requireAuth } from '../middleware/auth.js';
import { loginLimiter, registerLimiter } from '../middleware/rateLimiter.js';
import { isValidEmail, stripHtml } from '../middleware/sanitizer.js';

const router = express.Router();

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const rawEmail = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!rawEmail || !password) {
      return res.status(400).json({ error: 'Debes proporcionar tu correo y contraseña.' });
    }

    const user = await prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(rawEmail);

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Credenciales inválidas. Verifica tu correo y contraseña.' });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Error durante el inicio de sesión.' });
  }
});

router.post('/register', registerLimiter, async (req, res) => {
  try {
    const rawName = typeof req.body.name === 'string' ? stripHtml(req.body.name).trim() : '';
    const rawEmail = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!rawName || !rawEmail || !password) {
      return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
    }

    if (!isValidEmail(rawEmail)) {
      return res.status(400).json({ error: 'El formato de correo electrónico no es válido.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'La contraseña debe contener al menos 6 caracteres.' });
    }

    const existing = await prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(rawEmail);
    if (existing) {
      return res.status(400).json({ error: 'Este correo electrónico ya está registrado.' });
    }

    const password_hash = bcrypt.hashSync(password, 10);
    const id = uuidv4();
    const role = 'user'; // Registration always assigns 'user' role for security

    await prepare('INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)').run(
      id,
      rawName,
      rawEmail,
      password_hash,
      role
    );

    const user = await prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(id);
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Error durante el registro de cuenta.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({
    id: req.user.id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
  });
});

export default router;
