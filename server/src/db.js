import initSqlJs from 'sql.js';
import pg from 'pg';
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, statSync } from 'fs';
import { join } from 'path';
import { DATA_DIR, ensureDir, serverRoot } from './config.js';

const { Pool } = pg;

const dataDir = DATA_DIR;
const dbPath = join(dataDir, 'database.sqlite');

let isPg = false;
let pgPool = null;
let sqliteDb = null;
let pgConnectionError = null;

export function getDbStatus() {
  const rawDbUrl =
    process.env.DATABASE_URL ||
    process.env.DATABASE_PRIVATE_URL ||
    process.env.DATABASE_PUBLIC_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRESQL_URL ||
    process.env.SUPABASE_DATABASE_URL;

  const isDockerVolume = Boolean(process.env.DATA_DIR && process.env.DATA_DIR !== serverRoot);

  return {
    isPg,
    type: isPg
      ? 'PostgreSQL'
      : isDockerVolume
        ? 'SQLite (Volumen Persistente Docker)'
        : 'SQLite Local',
    error: pgConnectionError,
    hasDbUrl: Boolean((rawDbUrl || '').trim()),
  };
}

async function initSqlite() {
  console.log('📁 Inicializando base de datos local SQLite...');
  ensureDir(dataDir);
  const SQL = await initSqlJs();
  
  // Si el archivo en el volumen persistente no existe aún (ej: primer despliegue en VPS),
  // sembramos automáticamente desde la copia preconfigurada en initial-data para conservar
  // todos los datos (usuarios, países, ciudades, shuttles, reservas y configuraciones).
  if (!existsSync(dbPath)) {
    const seedCandidates = [
      join(serverRoot, 'initial-data', 'database.sqlite'),
      join(serverRoot, 'database.sqlite')
    ];
    for (const candidate of seedCandidates) {
      if (candidate !== dbPath && existsSync(candidate)) {
        try {
          const stats = statSync(candidate);
          if (stats.size > 0) {
            console.log(`📦 Inicializando volumen persistente con datos existentes desde (${candidate})...`);
            copyFileSync(candidate, dbPath);
            break;
          }
        } catch (copyErr) {
          console.warn(`No se pudo copiar base de datos inicial desde ${candidate}:`, copyErr.message);
        }
      }
    }
  }

  if (existsSync(dbPath)) {
    try {
      const fileBuffer = readFileSync(dbPath);
      sqliteDb = new SQL.Database(fileBuffer);
    } catch (readErr) {
      console.error('Error leyendo SQLite existente, creando nueva:', readErr);
      sqliteDb = new SQL.Database();
    }
  } else {
    sqliteDb = new SQL.Database();
  }

  sqliteDb.run(`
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
      trip_type TEXT DEFAULT 'shared',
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

  try {
    sqliteDb.run('CREATE UNIQUE INDEX IF NOT EXISTS idx_settings_key ON settings (key)');
    sqliteDb.run('CREATE INDEX IF NOT EXISTS idx_reviews_shuttle_id ON reviews (shuttle_id)');
    try {
      sqliteDb.run("ALTER TABLE bookings ADD COLUMN boarding_status TEXT DEFAULT 'pending'");
    } catch (colErr) {}
    try {
      sqliteDb.run("ALTER TABLE bookings ADD COLUMN payment_method TEXT DEFAULT 'pay_on_arrival'");
    } catch (colErr) {}
    try {
      sqliteDb.run("ALTER TABLE bookings ADD COLUMN payment_id TEXT");
    } catch (colErr) {}
    try {
      sqliteDb.run("ALTER TABLE bookings ADD COLUMN payment_details TEXT");
    } catch (colErr) {}
    try {
      sqliteDb.run("ALTER TABLE bookings ADD COLUMN idempotency_key TEXT");
    } catch (colErr) {}
    try {
      sqliteDb.run("CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_idempotency_key ON bookings (idempotency_key)");
    } catch (colErr) {}
    try {
      sqliteDb.run("ALTER TABLE countries ADD COLUMN is_available INTEGER DEFAULT 1");
    } catch (colErr) {}
    try {
      sqliteDb.run("ALTER TABLE cities ADD COLUMN is_available INTEGER DEFAULT 1");
    } catch (colErr) {}
    try {
      sqliteDb.run("ALTER TABLE shuttles ADD COLUMN is_available INTEGER DEFAULT 1");
    } catch (colErr) {}
    try {
      sqliteDb.run("ALTER TABLE shuttles ADD COLUMN trip_type TEXT DEFAULT 'shared'");
    } catch (colErr) {}
    try {
      sqliteDb.run("ALTER TABLE faqs ADD COLUMN question_fr TEXT");
    } catch (colErr) {}
    try {
      sqliteDb.run("ALTER TABLE faqs ADD COLUMN answer_fr TEXT");
    } catch (colErr) {}
  } catch (e) {}

  saveDb();
  return sqliteDb;
}

export async function initDb() {
  const rawDbUrl =
    process.env.DATABASE_URL ||
    process.env.DATABASE_PRIVATE_URL ||
    process.env.DATABASE_PUBLIC_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRESQL_URL ||
    process.env.SUPABASE_DATABASE_URL;

  const databaseUrl = (rawDbUrl || '').trim();

  // Only try PostgreSQL if databaseUrl exists and doesn't contain unfilled placeholder
  if (databaseUrl && !databaseUrl.includes('[YOUR-PASSWORD]') && !databaseUrl.includes('[tu-password]')) {
    try {
      console.log('🔌 Conectando a PostgreSQL (Base de datos en la nube)...');
      
      const pool = new Pool({
        connectionString: databaseUrl,
        ssl: databaseUrl.includes('localhost') ? false : { rejectUnauthorized: false },
        connectionTimeoutMillis: 10000,
      });

      const client = await pool.connect();
      try {
        await client.query(`
          CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT DEFAULT 'user',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );

          CREATE TABLE IF NOT EXISTS countries (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            slug TEXT UNIQUE NOT NULL,
            flag TEXT,
            description TEXT,
            image_url TEXT,
            is_available INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );

          CREATE TABLE IF NOT EXISTS cities (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            slug TEXT UNIQUE NOT NULL,
            country_id TEXT NOT NULL REFERENCES countries(id),
            description TEXT,
            image_url TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );

          CREATE TABLE IF NOT EXISTS shuttles (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            slug TEXT NOT NULL,
            origin_city_id TEXT NOT NULL REFERENCES cities(id),
            destination_city_id TEXT NOT NULL REFERENCES cities(id),
            price NUMERIC NOT NULL,
            duration_hours NUMERIC NOT NULL,
            schedule TEXT,
            availability TEXT DEFAULT 'Every day',
            availability_days TEXT DEFAULT '[0,1,2,3,4,5,6]',
            service_type TEXT DEFAULT 'local',
            trip_type TEXT DEFAULT 'shared',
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
            rating NUMERIC DEFAULT 5.0,
            review_count INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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
            total_price NUMERIC NOT NULL,
            status TEXT DEFAULT 'pending',
            payment_status TEXT DEFAULT 'pending',
            boarding_status TEXT DEFAULT 'pending',
            payment_method TEXT DEFAULT 'pay_on_arrival',
            payment_id TEXT,
            payment_details TEXT,
            idempotency_key TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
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
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );

          CREATE TABLE IF NOT EXISTS reviews (
            id TEXT PRIMARY KEY,
            shuttle_id TEXT NOT NULL REFERENCES shuttles(id) ON DELETE CASCADE,
            user_name TEXT NOT NULL,
            user_email TEXT,
            rating INTEGER NOT NULL,
            comment TEXT NOT NULL,
            status TEXT DEFAULT 'approved',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );

          CREATE TABLE IF NOT EXISTS image_storage (
            filename TEXT PRIMARY KEY,
            category TEXT NOT NULL,
            data TEXT NOT NULL,
            mime_type TEXT DEFAULT 'image/webp',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );

          CREATE UNIQUE INDEX IF NOT EXISTS idx_settings_key ON settings (key);
          CREATE INDEX IF NOT EXISTS idx_reviews_shuttle_id ON reviews (shuttle_id);
          ALTER TABLE bookings ADD COLUMN IF NOT EXISTS boarding_status TEXT DEFAULT 'pending';
          ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'pay_on_arrival';
          ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_id TEXT;
          ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_details TEXT;
          ALTER TABLE bookings ADD COLUMN IF NOT EXISTS idempotency_key TEXT;
          CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_idempotency_key ON bookings (idempotency_key);
          ALTER TABLE countries ADD COLUMN IF NOT EXISTS is_available INTEGER DEFAULT 1;
          ALTER TABLE cities ADD COLUMN IF NOT EXISTS is_available INTEGER DEFAULT 1;
          ALTER TABLE shuttles ADD COLUMN IF NOT EXISTS is_available INTEGER DEFAULT 1;
          ALTER TABLE shuttles ADD COLUMN IF NOT EXISTS trip_type TEXT DEFAULT 'shared';
          ALTER TABLE faqs ADD COLUMN IF NOT EXISTS question_fr TEXT;
          ALTER TABLE faqs ADD COLUMN IF NOT EXISTS answer_fr TEXT;
        `);
      } finally {
        client.release();
      }

      pgPool = pool;
      isPg = true;
      pgConnectionError = null;
      console.log('✅ PostgreSQL (Supabase) conectado e inicializado con éxito.');
      return pgPool;
    } catch (pgError) {
      const errLower = (pgError.message || '').toLowerCase();
      if (errLower.includes('enetunreach') || errLower.includes('network is unreachable') || (databaseUrl.includes('db.') && databaseUrl.includes('.supabase.co'))) {
        pgConnectionError = `Error de red IPv6 (${pgError.message}). Railway solo soporta IPv4. En Supabase debes usar el 'Connection Pooling' (Supavisor) con host 'aws-0-...pooler.supabase.com' (puerto 6543 o 5432) en lugar de la conexión directa db.xxx.supabase.co.`;
      } else if (errLower.includes('password authentication failed') || errLower.includes('authentication failed')) {
        pgConnectionError = `Error de autenticación: Contraseña de base de datos incorrecta en Supabase (${pgError.message}). Verifica tu contraseña en Supabase -> Project Settings -> Database.`;
      } else {
        pgConnectionError = `Error al conectar con PostgreSQL/Supabase: ${pgError.message}`;
      }

      console.error('⚠️ No se pudo conectar a PostgreSQL/Supabase:', pgConnectionError);
      console.log('🔄 Activando respaldo con base de datos local SQLite...');
      isPg = false;
      pgPool = null;
    }
  } else if (databaseUrl) {
    pgConnectionError = 'La variable DATABASE_URL contiene texto de ejemplo ([YOUR-PASSWORD] o [tu-password]). Reemplázalo por tu contraseña real de Supabase.';
    console.warn('⚠️ ' + pgConnectionError);
  } else {
    pgConnectionError = 'No se ha configurado la variable DATABASE_URL en Railway (Variables del servicio).';
  }

  return await initSqlite();
}

export function saveDb() {
  if (sqliteDb && !isPg) {
    try {
      ensureDir(dataDir);
      const data = sqliteDb.export();
      const buffer = Buffer.from(data);
      writeFileSync(dbPath, buffer);
    } catch (err) {
      console.error('Error guardando SQLite:', err);
    }
  }
}

export function getDb() {
  return isPg ? pgPool : sqliteDb;
}

const sanitizeParam = (val) => (val === undefined ? null : val);

function convertSqlForPg(sql) {
  let paramIndex = 1;
  return sql.replace(/\?/g, () => `$${paramIndex++}`);
}

export function prepare(sql) {
  return {
    run: async (...params) => {
      const cleanParams = params.map(sanitizeParam);
      if (isPg && pgPool) {
        const pgSql = convertSqlForPg(sql);
        const res = await pgPool.query(pgSql, cleanParams);
        return { changes: res.rowCount };
      } else {
        sqliteDb.run(sql, cleanParams);
        saveDb();
        return { changes: sqliteDb.getRowsModified() };
      }
    },
    get: async (...params) => {
      const cleanParams = params.map(sanitizeParam);
      if (isPg && pgPool) {
        const pgSql = convertSqlForPg(sql);
        const res = await pgPool.query(pgSql, cleanParams);
        return res.rows[0] || null;
      } else {
        const stmt = sqliteDb.prepare(sql);
        stmt.bind(cleanParams);
        if (stmt.step()) {
          const row = stmt.getAsObject();
          stmt.free();
          return row;
        }
        stmt.free();
        return null;
      }
    },
    all: async (...params) => {
      const cleanParams = params.map(sanitizeParam);
      if (isPg && pgPool) {
        const pgSql = convertSqlForPg(sql);
        const res = await pgPool.query(pgSql, cleanParams);
        return res.rows;
      } else {
        const results = [];
        const stmt = sqliteDb.prepare(sql);
        stmt.bind(cleanParams);
        while (stmt.step()) {
          results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
      }
    }
  };
}
