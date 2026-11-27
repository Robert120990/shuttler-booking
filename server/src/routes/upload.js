import express from 'express';
import multer from 'multer';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { IMAGES_DIR, ensureDir } from '../config.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();
const publicDir = IMAGES_DIR;

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes JPG, PNG o WEBP'));
    }
  },
});

// Upload and process image (Admin only)
router.post('/image', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se proporcionó ninguna imagen.' });
    }

    const { type } = req.body;
    const allowedTypes = ['country', 'city', 'shuttle'];
    
    if (!type || !allowedTypes.includes(type)) {
      return res.status(400).json({ error: 'Tipo de imagen inválido. Use: country, city, o shuttle.' });
    }

    const typeToFolder = { country: 'countries', city: 'cities', shuttle: 'shuttles' };
    const folderName = typeToFolder[type];
    const categoryDir = path.join(publicDir, folderName);
    
    ensureDir(categoryDir);

    const filename = `${uuidv4()}.webp`;
    const filepath = path.join(categoryDir, filename);

    let width = 1920;
    let height = 1080;
    
    if (type === 'city') {
      width = 800;
      height = 600;
    } else if (type === 'shuttle') {
      width = 800;
      height = 600;
    }

    // Re-encoding through Sharp converts to clean WebP and strips any malicious EXIF or polyglot payloads
    const webpBuffer = await sharp(req.file.buffer)
      .resize(width, height, {
        fit: 'cover',
        position: 'center',
      })
      .webp({ quality: 80 })
      .toBuffer();

    fs.writeFileSync(filepath, webpBuffer);

    // Persist in DB so Railway/Docker container restarts never lose user uploads
    try {
      const base64Data = webpBuffer.toString('base64');
      const { prepare, getDbStatus } = await import('../db.js');
      const status = getDbStatus();
      if (status.isPg) {
        await prepare(`
          INSERT INTO image_storage (filename, category, data, mime_type)
          VALUES (?, ?, ?, ?)
          ON CONFLICT (filename) DO UPDATE SET data = EXCLUDED.data
        `).run(filename, folderName, base64Data, 'image/webp');
      } else {
        await prepare(`
          INSERT OR REPLACE INTO image_storage (filename, category, data, mime_type)
          VALUES (?, ?, ?, ?)
        `).run(filename, folderName, base64Data, 'image/webp');
      }
    } catch (dbErr) {
      console.warn('Advertencia: No se pudo respaldar imagen en BD:', dbErr.message);
    }

    const imageUrl = `/images/${folderName}/${filename}`;

    res.json({
      success: true,
      url: imageUrl,
      filename,
    });
  } catch (error) {
    console.error('Error uploading image:', error);
    res.status(500).json({ error: 'Error al procesar la imagen.' });
  }
});

// Delete image safely with strict path traversal protection (Admin only)
router.delete('/image', requireAdmin, async (req, res) => {
  try {
    const rawUrl = typeof req.body.url === 'string' ? req.body.url : '';
    
    if (!rawUrl) {
      return res.status(400).json({ error: 'URL de imagen requerida.' });
    }

    // Extract bare filename and sanitize
    const filename = path.basename(rawUrl.split('?')[0]);
    if (!filename || !/^[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp)$/i.test(filename)) {
      return res.status(400).json({ error: 'Nombre de archivo inválido.' });
    }

    // Determine category folder
    const urlParts = rawUrl.split('/').filter(Boolean);
    const categoryIndex = urlParts.indexOf('images');
    const folder = (categoryIndex !== -1 && urlParts[categoryIndex + 1]) ? urlParts[categoryIndex + 1] : null;
    const allowedFolders = ['countries', 'cities', 'shuttles'];

    let targetFile = null;
    if (folder && allowedFolders.includes(folder)) {
      const candidate = path.resolve(publicDir, folder, filename);
      if (candidate.startsWith(path.resolve(publicDir))) {
        targetFile = candidate;
      }
    } else {
      // Search inside the 3 allowed subdirectories
      for (const f of allowedFolders) {
        const candidate = path.resolve(publicDir, f, filename);
        if (candidate.startsWith(path.resolve(publicDir)) && fs.existsSync(candidate)) {
          targetFile = candidate;
          break;
        }
      }
    }

    if (!targetFile || !targetFile.startsWith(path.resolve(publicDir))) {
      return res.status(400).json({ error: 'Ruta no permitida o fuera del directorio autorizado.' });
    }

    try {
      const { prepare } = await import('../db.js');
      await prepare('DELETE FROM image_storage WHERE filename = ?').run(filename);
    } catch (_) {}

    if (fs.existsSync(targetFile)) {
      fs.unlinkSync(targetFile);
      res.json({ success: true, message: 'Imagen eliminada exitosamente.' });
    } else {
      res.status(404).json({ error: 'Imagen no encontrada.' });
    }
  } catch (error) {
    console.error('Error deleting image:', error);
    res.status(500).json({ error: 'Error al eliminar la imagen.' });
  }
});

export default router;
