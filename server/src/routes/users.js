import express from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { prepare } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { isValidEmail, stripHtml } from '../middleware/sanitizer.js';

const router = express.Router();

// All user management routes require admin privileges
router.use(requireAdmin);

// Get all users (passwords never exposed)
router.get('/', async (req, res) => {
  try {
    const users = await prepare('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC').all();
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Error al obtener la lista de usuarios.' });
  }
});

// Get user by ID
router.get('/:id', async (req, res) => {
  try {
    const user = await prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }
    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Error al obtener el usuario.' });
  }
});

// Create user
router.post('/', async (req, res) => {
  try {
    const rawName = typeof req.body.name === 'string' ? stripHtml(req.body.name).trim() : '';
    const rawEmail = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const role = req.body.role === 'admin' ? 'admin' : 'user';

    if (!rawName || !rawEmail || !password) {
      return res.status(400).json({ error: 'Nombre, correo y contraseña son campos obligatorios.' });
    }

    if (!isValidEmail(rawEmail)) {
      return res.status(400).json({ error: 'El formato de correo no es válido.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'La contraseña debe tener un mínimo de 6 caracteres.' });
    }

    const existing = await prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(rawEmail);
    if (existing) {
      return res.status(400).json({ error: 'Este correo electrónico ya está registrado.' });
    }

    const id = uuidv4();
    const password_hash = bcrypt.hashSync(password, 10);

    await prepare(
      'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    ).run(id, rawName, rawEmail, password_hash, role);

    const newUser = await prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(id);
    res.status(201).json(newUser);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Error al crear el usuario.' });
  }
});

// Update user
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prepare('SELECT id, role FROM users WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    const rawName = req.body.name !== undefined ? stripHtml(String(req.body.name)).trim() : null;
    const rawEmail = req.body.email !== undefined ? String(req.body.email).trim().toLowerCase() : null;
    const role = req.body.role === 'admin' ? 'admin' : req.body.role === 'user' ? 'user' : null;
    const password = typeof req.body.password === 'string' ? req.body.password : null;

    // Check email uniqueness if email is changed
    if (rawEmail) {
      if (!isValidEmail(rawEmail)) {
        return res.status(400).json({ error: 'El formato del correo electrónico no es válido.' });
      }
      const emailCheck = await prepare('SELECT id FROM users WHERE LOWER(email) = ? AND id != ?').get(rawEmail, id);
      if (emailCheck) {
        return res.status(400).json({ error: 'El correo electrónico ya está en uso por otra cuenta.' });
      }
    }

    // Prevent demoting the last admin
    if (role && role !== 'admin' && existing.role === 'admin') {
      const adminCountRow = await prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'").get();
      if ((adminCountRow?.count || 0) <= 1) {
        return res.status(400).json({ error: 'No se puede remover el rol al único administrador del sistema.' });
      }
    }

    if (password && password.trim() !== '') {
      if (password.length < 6) {
        return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres.' });
      }
      const password_hash = bcrypt.hashSync(password, 10);
      await prepare(
        'UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), role = COALESCE(?, role), password_hash = ? WHERE id = ?'
      ).run(rawName, rawEmail, role, password_hash, id);
    } else {
      await prepare(
        'UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), role = COALESCE(?, role) WHERE id = ?'
      ).run(rawName, rawEmail, role, id);
    }

    const updatedUser = await prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(id);
    res.json(updatedUser);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Error al actualizar el usuario.' });
  }
});

// Delete user
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prepare('SELECT id, role FROM users WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    // Prevent deleting oneself
    if (req.user?.id === id) {
      return res.status(400).json({ error: 'Por seguridad, no puedes eliminar tu propia cuenta de administrador activa.' });
    }

    // Prevent deleting the last admin
    if (existing.role === 'admin') {
      const adminCountRow = await prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'").get();
      if ((adminCountRow?.count || 0) <= 1) {
        return res.status(400).json({ error: 'No se puede eliminar al único administrador del sistema.' });
      }
    }

    await prepare('DELETE FROM users WHERE id = ?').run(id);
    res.json({ message: 'Usuario eliminado exitosamente.' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Error al eliminar el usuario.' });
  }
});

export default router;
