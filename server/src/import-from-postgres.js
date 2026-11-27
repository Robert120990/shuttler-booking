import pg from 'pg';
import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.join(__dirname, '..');
const root = path.join(serverRoot, '..');

const rawUrl = process.env.DATABASE_URL || process.argv[2];

if (!rawUrl || !rawUrl.trim()) {
  console.error('❌ Debes proporcionar la URL de PostgreSQL/Supabase.');
  console.log('Uso: node src/import-from-postgres.js "postgresql://usuario:password@host:puerto/dbname"');
  process.exit(1);
}

const databaseUrl = rawUrl.trim();

async function run() {
  console.log('🔌 Conectando a PostgreSQL en la nube...');
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: databaseUrl.includes('localhost') ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });

  const client = await pool.connect();
  console.log('✅ Conexión establecida con la base de datos de la nube.');

  const SQL = await initSqlJs();
  const db = new SQL.Database();

  const tables = [
    'users',
    'countries',
    'cities',
    'shuttles',
    'bookings',
    'faqs',
    'settings',
    'hostels',
    'reviews',
    'image_storage'
  ];

  // 1. Crear esquema idéntico en SQLite
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS countries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      flag TEXT,
      description TEXT,
      image_url TEXT,
      is_available INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS cities (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      country_id TEXT NOT NULL REFERENCES countries(id),
      description TEXT,
      image_url TEXT,
      is_available INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS shuttles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      origin_city_id TEXT NOT NULL REFERENCES cities(id),
      destination_city_id TEXT NOT NULL REFERENCES cities(id),
      price REAL NOT NULL,
      duration_hours REAL NOT NULL,
      schedule TEXT,
      availability TEXT DEFAULT 'Every day',
      availability_days TEXT DEFAULT '[0,1,2,3,4,5,6]',
      service_type TEXT DEFAULT 'local',
      description TEXT,
      included TEXT,
      to_bring TEXT,
      luggage_policy TEXT,
      luggage_options TEXT DEFAULT '[]',
      pickup_info TEXT,
      cancellation_policy TEXT,
      operator TEXT,
      pets_allowed INTEGER DEFAULT 0,
      image_url TEXT,
      is_available INTEGER DEFAULT 1,
      rating REAL DEFAULT 5.0,
      review_count INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id),
      shuttle_id TEXT NOT NULL REFERENCES shuttles(id),
      date TEXT NOT NULL,
      pickup_location TEXT NOT NULL,
      dropoff_location TEXT NOT NULL,
      passenger_name TEXT,
      passenger_email TEXT,
      passenger_phone TEXT,
      seats INTEGER DEFAULT 1,
      extra_luggage INTEGER DEFAULT 0,
      total_price REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      payment_status TEXT DEFAULT 'pending',
      boarding_status TEXT DEFAULT 'pending',
      payment_method TEXT DEFAULT 'pay_on_arrival',
      payment_id TEXT,
      payment_details TEXT,
      idempotency_key TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      pickup_person_name TEXT
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      question_en TEXT,
      question_fr TEXT,
      answer TEXT NOT NULL,
      answer_en TEXT,
      answer_fr TEXT,
      category TEXT,
      "order" INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      key TEXT UNIQUE NOT NULL,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS hostels (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city_id TEXT NOT NULL REFERENCES cities(id),
      address TEXT,
      phone TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      shuttle_id TEXT NOT NULL REFERENCES shuttles(id) ON DELETE CASCADE,
      user_name TEXT NOT NULL,
      user_email TEXT,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      status TEXT DEFAULT 'approved',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS image_storage (
      filename TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      data TEXT NOT NULL,
      mime_type TEXT DEFAULT 'image/webp',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log('📥 Descargando registros tabla por tabla...');

  let totalRecords = 0;
  for (const table of tables) {
    try {
      const res = await client.query(`SELECT * FROM "${table}"`);
      const rows = res.rows;
      console.log(`   - ${table}: ${rows.length} registros encontrados.`);

      if (rows.length > 0) {
        for (const row of rows) {
          const keys = Object.keys(row);
          const columns = keys.map(k => `"${k}"`).join(', ');
          const placeholders = keys.map(() => '?').join(', ');
          const values = keys.map(k => {
            const val = row[k];
            if (val instanceof Date) return val.toISOString();
            if (typeof val === 'object' && val !== null) return JSON.stringify(val);
            return val === undefined ? null : val;
          });

          const sql = `INSERT OR REPLACE INTO "${table}" (${columns}) VALUES (${placeholders})`;
          db.run(sql, values);
          totalRecords++;
        }
      }
    } catch (tblErr) {
      console.warn(`   ⚠️ Advertencia en tabla ${table}: ${tblErr.message}`);
    }
  }

  // 2. Extraer imágenes guardadas en base64 de image_storage a disco si existen
  try {
    const imagesRes = await client.query('SELECT filename, category, data FROM image_storage');
    if (imagesRes.rows && imagesRes.rows.length > 0) {
      console.log(`🖼️ Extrayendo ${imagesRes.rows.length} imágenes de usuario a disco...`);
      for (const img of imagesRes.rows) {
        const destFolder = path.join(serverRoot, 'public', 'images', img.category || 'cities');
        if (!fs.existsSync(destFolder)) fs.mkdirSync(destFolder, { recursive: true });
        const filePath = path.join(destFolder, img.filename);
        fs.writeFileSync(filePath, Buffer.from(img.data, 'base64'));
      }
    }
  } catch (_) {}

  client.release();
  await pool.end();

  // 3. Exportar base de datos SQLite sincronizada
  const data = db.export();
  const buffer = Buffer.from(data);

  const localDb = path.join(serverRoot, 'database.sqlite');
  const initialDb = path.join(serverRoot, 'initial-data', 'database.sqlite');

  fs.writeFileSync(localDb, buffer);
  if (!fs.existsSync(path.dirname(initialDb))) fs.mkdirSync(path.dirname(initialDb), { recursive: true });
  fs.writeFileSync(initialDb, buffer);

  console.log(`\n🎉 ¡Importación completada con éxito!`);
  console.log(`📊 Total de registros migrados: ${totalRecords}`);
  console.log(`📁 Guardado en:`);
  console.log(`   - ${localDb}`);
  console.log(`   - ${initialDb}`);
}

run().catch(err => {
  console.error('❌ Error durante la importación:', err);
  process.exit(1);
});
