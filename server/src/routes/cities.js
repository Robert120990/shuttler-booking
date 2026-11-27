import express from 'express';
import { prepare } from '../db.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const cities = await prepare(`
      SELECT c.*, co.name as country_name, co.slug as country_slug,
             co.is_available as country_is_available, co.description as country_description
      FROM cities c 
      JOIN countries co ON c.country_id = co.id 
      ORDER BY c.name
    `).all();

    const sorted = [...cities].sort((a, b) => {
      const aCountryAvail = a.country_is_available !== 0 && a.country_is_available !== false;
      const bCountryAvail = b.country_is_available !== 0 && b.country_is_available !== false;

      const aCityAvail = a.is_available !== 0 && a.is_available !== false && a.is_available !== '0';
      const bCityAvail = b.is_available !== 0 && b.is_available !== false && b.is_available !== '0';

      const aDesc = (a.country_description || '').toLowerCase();
      const bDesc = (b.country_description || '').toLowerCase();
      const aTextUnavail = aDesc.includes('no disponible') || aDesc.includes('not available') || aDesc.includes('unavailable') || aDesc.includes('no habilitado');
      const bTextUnavail = bDesc.includes('no disponible') || bDesc.includes('not available') || bDesc.includes('unavailable') || bDesc.includes('no habilitado');

      const aEffective = aCountryAvail && aCityAvail && !aTextUnavail;
      const bEffective = bCountryAvail && bCityAvail && !bTextUnavail;

      if (aEffective && !bEffective) return -1;
      if (!aEffective && bEffective) return 1;
      return (a.name || '').localeCompare(b.name || '');
    });

    res.json(sorted);
  } catch (error) {
    console.error('Error fetching cities:', error);
    res.status(500).json({ error: 'Failed to fetch cities' });
  }
});

router.get('/country/:countrySlug', async (req, res) => {
  try {
    const cities = await prepare(`
      SELECT c.* FROM cities c 
      JOIN countries co ON c.country_id = co.id 
      WHERE co.slug = ? AND (c.is_available IS NULL OR (c.is_available != 0 AND c.is_available != '0'))
      ORDER BY c.name
    `).all(req.params.countrySlug);
    res.json(cities);
  } catch (error) {
    console.error('Error fetching cities by country:', error);
    res.status(500).json({ error: 'Failed to fetch cities' });
  }
});

router.get('/:slug', async (req, res) => {
  try {
    const city = await prepare(`
      SELECT c.*, co.name as country_name, co.slug as country_slug,
             co.is_available as country_is_available, co.description as country_description
      FROM cities c 
      JOIN countries co ON c.country_id = co.id 
      WHERE c.slug = ?
    `).get(req.params.slug);
    
    if (!city) return res.status(404).json({ error: 'City not found' });
    res.json(city);
  } catch (error) {
    console.error('Error fetching city:', error);
    res.status(500).json({ error: 'Failed to fetch city' });
  }
});

import { requireAdmin } from '../middleware/auth.js';

router.post('/', requireAdmin, async (req, res) => {
  try {
    const { name, slug, country_id, description, image_url, is_available } = req.body;
    const id = uuidv4();
    const resolvedAvailable = is_available !== undefined ? (is_available ? 1 : 0) : 1;
    
    await prepare('INSERT INTO cities (id, name, slug, country_id, description, image_url, is_available) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, name, slug, country_id, description, image_url, resolvedAvailable);
    
    const city = await prepare(`
      SELECT c.*, co.name as country_name, co.slug as country_slug,
             co.is_available as country_is_available, co.description as country_description
      FROM cities c 
      JOIN countries co ON c.country_id = co.id 
      WHERE c.id = ?
    `).get(id);
    res.status(201).json(city);
  } catch (error) {
    console.error('Error creating city:', error);
    res.status(500).json({ error: 'Failed to create city' });
  }
});

router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { name, description, image_url, country_id, is_available } = req.body;
    const resolvedAvailable = is_available !== undefined ? (is_available ? 1 : 0) : null;
    
    await prepare(`
      UPDATE cities 
      SET name = COALESCE(?, name), 
          description = COALESCE(?, description), 
          image_url = COALESCE(?, image_url), 
          country_id = COALESCE(?, country_id),
          is_available = COALESCE(?, is_available)
      WHERE id = ?
    `).run(name, description, image_url, country_id, resolvedAvailable, req.params.id);
    
    const city = await prepare(`
      SELECT c.*, co.name as country_name, co.slug as country_slug,
             co.is_available as country_is_available, co.description as country_description
      FROM cities c 
      JOIN countries co ON c.country_id = co.id 
      WHERE c.id = ?
    `).get(req.params.id);
    res.json(city);
  } catch (error) {
    console.error('Error updating city:', error);
    res.status(500).json({ error: 'Failed to update city' });
  }
});

// PATCH /api/cities/:id/toggle-availability
router.patch('/:id/toggle-availability', requireAdmin, async (req, res) => {
  try {
    const city = await prepare('SELECT * FROM cities WHERE id = ?').get(req.params.id);
    if (!city) return res.status(404).json({ error: 'City not found' });
    
    const currentAvailable = city.is_available !== 0 && city.is_available !== false && city.is_available !== '0';
    const newStatus = currentAvailable ? 0 : 1;

    await prepare('UPDATE cities SET is_available = ? WHERE id = ?').run(newStatus, req.params.id);
    const updated = await prepare(`
      SELECT c.*, co.name as country_name, co.slug as country_slug,
             co.is_available as country_is_available, co.description as country_description
      FROM cities c 
      JOIN countries co ON c.country_id = co.id 
      WHERE c.id = ?
    `).get(req.params.id);
    res.json(updated);
  } catch (error) {
    console.error('Error toggling city availability:', error);
    res.status(500).json({ error: 'Failed to toggle city availability' });
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await prepare('DELETE FROM cities WHERE id = ?').run(req.params.id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting city:', error);
    res.status(500).json({ error: 'Failed to delete city' });
  }
});

export default router;
