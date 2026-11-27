import express from 'express';
import { prepare } from '../db.js';
import { v4 as uuidv4 } from 'uuid';
import { getSettings, sendTestEmail, DEFAULT_SETTINGS, DEFAULT_POPULAR_ROUTES } from '../utils/mailer.js';
import { requireAdmin } from '../middleware/auth.js';
import { testMailLimiter } from '../middleware/rateLimiter.js';
import { isValidEmail } from '../middleware/sanitizer.js';

const router = express.Router();

const MAX_POPULAR_ROUTES = 12;

/**
 * Parse, sanitize, deduplicate, and cap popular route entries.
 * Returns null if input is invalid and fallbackToDefault is false.
 */
export function parsePopularRoutes(raw, fallbackToDefault = true) {
  let parsed = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return fallbackToDefault ? [...DEFAULT_POPULAR_ROUTES] : null;
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return fallbackToDefault ? [...DEFAULT_POPULAR_ROUTES] : null;
    }
  }

  if (!Array.isArray(parsed)) {
    return fallbackToDefault ? [...DEFAULT_POPULAR_ROUTES] : null;
  }

  const seen = new Set();
  const normalized = [];

  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    const from = String(item.from ?? '').trim().slice(0, 80);
    const to = String(item.to ?? '').trim().slice(0, 80);
    if (!from || !to) continue;

    const dedupeKey = `${from.toLowerCase()}::${to.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    normalized.push({ from, to });
    if (normalized.length >= MAX_POPULAR_ROUTES) break;
  }

  return normalized;
}

// GET /api/settings/public - Public contact and branding info (Safe, no secrets)
router.get('/public', async (req, res) => {
  try {
    const settings = await getSettings();
    const publicSettings = {
      contact_email: settings.contact_email || 'trailexplorersv@gmail.com',
      contact_phone: settings.contact_phone || '+503 6988 4697',
      contact_whatsapp: settings.contact_whatsapp || '+503 6988 4697',
      contact_address: settings.contact_address || 'San Salvador, El Salvador',
      contact_hours: settings.contact_hours || 'Lunes a Domingo: 24/7',
      social_facebook: settings.social_facebook || 'https://www.facebook.com/share/19HEU96gE6/',
      social_instagram: settings.social_instagram || 'https://instagram.com/trailexplorersv',
      social_tiktok: settings.social_tiktok || 'https://tiktok.com/trail_explorersv',
      popular_routes: parsePopularRoutes(settings.popular_routes, true),
      // Payment Gateways public configuration
      paypal_enabled: settings.paypal_enabled === 'true',
      paypal_client_id: settings.paypal_client_id || '',
      paypal_env: settings.paypal_env || 'sandbox',
      wompi_enabled: settings.wompi_enabled === 'true',
      wompi_public_key: settings.wompi_public_key || '',
      wompi_env: settings.wompi_env || 'sandbox',
      pay_on_arrival_enabled: settings.pay_on_arrival_enabled !== 'false',
      pay_on_arrival_instructions: settings.pay_on_arrival_instructions || 'Paga en efectivo en USD o mediante transferencia local al momento de abordar la unidad.',
    };
    res.json(publicSettings);
  } catch (error) {
    console.error('Error fetching public settings:', error);
    res.status(500).json({ error: 'Error al obtener información pública.' });
  }
});

// GET /api/settings/db-status - Database connectivity diagnosis (Admin only)
router.get('/db-status', requireAdmin, async (req, res) => {
  try {
    const { getDbStatus } = await import('../db.js');
    res.json(getDbStatus());
  } catch (err) {
    res.status(500).json({ error: 'Error al consultar estado de base de datos.' });
  }
});

// GET /api/settings - Retrieve all settings (Admin only)
router.get('/', requireAdmin, async (req, res) => {
  try {
    const { getDbStatus } = await import('../db.js');
    const settings = await getSettings();
    res.json({
      ...settings,
      _db_status: getDbStatus(),
    });
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ error: 'Error al obtener la configuración.' });
  }
});

// POST /api/settings - Save / update settings (Admin only)
router.post('/', requireAdmin, async (req, res) => {
  try {
    const settingsData = req.body;
    if (typeof settingsData !== 'object' || settingsData === null) {
      return res.status(400).json({ error: 'Datos de configuración inválidos.' });
    }

    let validatedPopularRoutes = null;
    if (Object.prototype.hasOwnProperty.call(settingsData, 'popular_routes')) {
      validatedPopularRoutes = parsePopularRoutes(settingsData.popular_routes, false);
      if (validatedPopularRoutes === null) {
        return res.status(400).json({ error: 'Formato inválido para las rutas populares.' });
      }
    }

    for (const [key, value] of Object.entries(settingsData)) {
      if (typeof key === 'string' && key.trim()) {
        const cleanKey = key.trim();
        const strVal =
          cleanKey === 'popular_routes'
            ? JSON.stringify(validatedPopularRoutes)
            : value === undefined || value === null
              ? ''
              : String(value).trim();

        // Do not wipe out existing password or secret credentials with empty string
        if ((cleanKey === 'smtp_pass' || cleanKey === 'smtp_user' || cleanKey === 'paypal_secret_key' || cleanKey === 'wompi_private_key') && !strVal) {
          continue;
        }

        const existing = await prepare('SELECT id FROM settings WHERE key = ?').get(cleanKey);
        if (existing) {
          await prepare('UPDATE settings SET value = ? WHERE key = ?').run(strVal, cleanKey);
        } else {
          await prepare('INSERT INTO settings (id, key, value) VALUES (?, ?, ?)').run(uuidv4(), cleanKey, strVal);
        }
      }
    }

    const updatedSettings = await getSettings();
    res.json({ message: 'Configuración guardada exitosamente.', settings: updatedSettings });
  } catch (error) {
    console.error('Error saving settings:', error);
    res.status(500).json({ error: error.message || 'Error al guardar la configuración.' });
  }
});

// POST /api/settings/test-smtp - Send test email (Admin only + Rate Limited)
router.post('/test-smtp', requireAdmin, testMailLimiter, async (req, res) => {
  try {
    const savedSettings = await getSettings();

    const provider = req.body.email_provider || savedSettings.email_provider || 'smtp';
    const resendApiKey = (provider === 'resend' ? (req.body.resend_api_key || savedSettings.resend_api_key || '') : '').trim();
    const brevoApiKey = (provider === 'brevo' ? (req.body.brevo_api_key || savedSettings.brevo_api_key || '') : '').trim();

    let host = (req.body.smtp_host || savedSettings.smtp_host || DEFAULT_SETTINGS.smtp_host).trim();
    let port = (req.body.smtp_port || savedSettings.smtp_port || DEFAULT_SETTINGS.smtp_port).toString().trim();
    let secure = req.body.smtp_secure !== undefined ? req.body.smtp_secure : savedSettings.smtp_secure;
    let user = (req.body.smtp_user || savedSettings.smtp_user || DEFAULT_SETTINGS.smtp_user).trim();
    let pass = (req.body.smtp_pass || savedSettings.smtp_pass || DEFAULT_SETTINGS.smtp_pass).trim();
    let from = (req.body.smtp_from || savedSettings.smtp_from || DEFAULT_SETTINGS.smtp_from).trim();

    // Sanitize placeholder values
    if (user === 'smtp_account@gmail.com' || !user) {
      user = DEFAULT_SETTINGS.smtp_user;
    }
    if (pass === 'secretpassword' || !pass) {
      pass = DEFAULT_SETTINGS.smtp_pass;
    }

    const rawEmail = req.body.target_email || req.body.test_email || req.body.notification_email || user;
    const emailToSend = (rawEmail || '').split(',')[0].trim();

    if (!isValidEmail(emailToSend)) {
      return res.status(400).json({ error: 'Debes ingresar un correo destinatario de prueba válido.' });
    }

    if (provider === 'resend' && !resendApiKey) {
      return res.status(400).json({ error: 'Debes ingresar tu Clave API de Resend (re_) para realizar la prueba.' });
    }

    if (provider === 'brevo' && !brevoApiKey) {
      return res.status(400).json({ error: 'Debes ingresar tu Clave API de Brevo (xkeysib-) para realizar la prueba.' });
    }

    const config = {
      email_provider: provider,
      resend_api_key: resendApiKey,
      brevo_api_key: brevoApiKey,
      smtp_host: host,
      smtp_port: port,
      smtp_secure: secure,
      smtp_user: user,
      smtp_pass: pass,
      smtp_from: from,
    };

    await sendTestEmail(config, emailToSend);
    const methodDesc = provider === 'brevo' ? 'vía Brevo API (HTTPS)' : provider === 'resend' ? 'vía Resend API (HTTPS)' : 'vía Servidor SMTP';
    res.json({ success: true, message: `¡Correo de prueba enviado exitosamente a ${emailToSend} (${methodDesc})!` });
  } catch (error) {
    console.error('Error sending test email:', error);
    let errorMsg = error.message || error.response || 'Error de conexión con el servicio de correo';

    if (errorMsg.includes('535') || errorMsg.includes('BadCredentials') || errorMsg.includes('Username and Password not accepted') || error.code === 'EAUTH') {
      errorMsg = 'Error de autenticación SMTP (535): Google rechazó las credenciales. Si estás usando una cuenta de Gmail (@gmail.com), debes generar una "Contraseña de Aplicación" de 16 letras en https://myaccount.google.com/apppasswords.';
    } else if (error.code === 'ETIMEDOUT' || error.code === 'ESOCKET' || error.code === 'ECONNRESET' || error.code === 'ECONNREFUSED' || errorMsg.includes('timeout')) {
      errorMsg = 'Tiempo de espera agotado: El servidor en la nube (Railway) bloquea por cortafuegos las conexiones salientes por los puertos SMTP 587 y 465. Para solucionarlo sin costo, selecciona la opción "Resend API (HTTPS)" en la parte superior e ingresa tu clave API gratuita de resend.com (funciona por puerto HTTPS 443 sin bloqueos).';
    } else if (error.code === 'ENOTFOUND') {
      errorMsg = `No se pudo encontrar el servidor SMTP (${req.body.smtp_host}). Verifica que el nombre del host sea correcto.`;
    }

    res.status(400).json({ error: errorMsg });
  }
});

export default router;
