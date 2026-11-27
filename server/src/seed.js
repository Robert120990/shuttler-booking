import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { prepare } from './db.js';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import { generateShuttleImage } from './utils/imageUtils.js';
import { IMAGES_DIR, ensureDir } from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoImagesDir = path.join(__dirname, '../public/images');

const getImageUrl = (category, filename) => `/images/${category}/${filename}`;

export const DEFAULT_COUNTRY_IMAGES = {
  'costa-rica': '4d71c2d3-11a8-46a4-888c-f7a4b03cab55.webp',
  'guatemala': '89018267-ca97-4fe4-baa8-449638d316d9.webp',
  'el-salvador': '6cc37ed0-3747-4048-a2a4-2847f188047f.webp',
  'nicaragua': '6b8697be-6d0d-4684-846a-47ac018a673b.webp',
  'panama': 'f8f00ad1-7c97-4b0e-a1c0-289d148df740.webp',
  'mexico': '44d2d2a3-5956-41d2-8e9f-32cdd172dddf.webp',
  'belize': 'a4ae4ec7-d24a-4016-ac1a-0a0ac14ce3d5.webp',
  'honduras': '264f72b4-e00c-4c72-a914-52f153f1fdba.webp',
};

export const DEFAULT_CITY_IMAGES = {
  // Costa Rica
  'la-fortuna': '34107515-6273-4ac1-b253-651ed7f5ffae.webp',
  'monteverde': '20fee31d-acef-45e3-95f6-9abc6a57b04f.webp',
  'san-jose': 'e721c134-70c3-47ef-bcf4-cec7adecfecf.webp',
  'tamarindo': '15a76da7-3542-46c9-a10f-92852176bad1.webp',
  'puerto-viejo': 'b3c16504-2805-4c6e-a132-0df6279e81a5.webp',
  'liberia': '26f20d73-2ef8-4c14-b1e8-1ae8696650b7.webp',
  // Guatemala
  'antigua-guatemala': '87482884-3c34-41dd-a048-fe833611d110.webp',
  'flores-peten': '5548339a-37e5-4cac-b192-70f38b7f86d6.webp',
  'panajachel': '372dc37d-b613-4ed3-944d-77bc66bf42e1.webp',
  'quetzaltenango': 'd4014625-3505-49d4-98f9-3f803e56cc9e.webp',
  'guatemala-city': '48d64f60-a1d8-4f7e-bd31-431772855d73.webp',
  // El Salvador (ciudades principales y destinos turísticos)
  'el-tunco': 'ea33d26b-81c3-4346-a173-e8649f02111a.webp',
  'playa-el-tunco': 'ea33d26b-81c3-4346-a173-e8649f02111a.webp',
  'santa-ana': '9b972527-384b-4567-94b0-226201b994fa.webp',
  'san-salvador': '0a45d200-8afc-468a-a572-db3f8b37fdec.webp',
  'suchitoto': '40b7bc4f-2d7f-495f-82e7-ff90f4c71d50.webp',
  'el-zonte': 'city-el-zonte-sv.webp',
  'playa-el-zonte': 'city-el-zonte-sv.webp',
  'juayua': 'city-juayua-sv.webp',
  'lago-de-coatepeque': 'city-coatepeque-sv.webp',
  'coatepeque': 'city-coatepeque-sv.webp',
  'la-libertad': 'city-la-libertad-sv.webp',
  'puerto-de-la-libertad': 'city-la-libertad-sv.webp',
  'concepcion-de-ataco': 'city-ataco-sv.webp',
  'ataco': 'city-ataco-sv.webp',
  'costa-del-sol': 'city-costa-del-sol-sv.webp',
  'playa-costa-del-sol': 'city-costa-del-sol-sv.webp',
  'san-miguel': 'city-el-zonte-sv.webp',
  'el-cuco': 'city-el-zonte-sv.webp',
  'playa-las-flores': 'city-el-zonte-sv.webp',
  'ruta-de-las-flores': 'city-juayua-sv.webp',
  // Nicaragua
  'granada': '38071664-3768-4fdb-a122-8094435b16c5.webp',
  'leon': '3b886163-05b6-43cf-8e4f-34860c0db141.webp',
  'san-juan-del-sur': 'bd9b8903-c90c-473f-bf97-429098be79fe.webp',
  'managua': '43f6119f-afdc-446e-a406-67b018c8684c.webp',
  // Panama
  'bocas-del-toro': '4fc4772a-9c6d-4c72-abfd-5c3229fdff88.webp',
  'boquete': '4fffefdc-e521-49f8-a0e2-3e6ce1adf54d.webp',
  'panama-city': '12cb407b-425d-46ee-826b-03f2a55275dc.webp',
  // Mexico
  'palenque': '74ff7732-331c-4c9c-9f6a-ab8cbcd0d34e.webp',
  'san-cristobal-de-las-casas': 'c67335c8-2c03-446c-b99c-05bd25b54176.webp',
  // Belize
  'belize-city': '7c088f7c-08f0-450f-ab22-61417ffb8294.webp',
  'san-ignacio': 'a825043e-a741-4072-98d6-9203c2248ef3.webp',
  // Honduras
  'copan-ruinas': 'f3947644-620f-42eb-af30-35315a80c4a7.webp',
  'la-ceiba': '7590f472-4121-4de9-9c5c-a41c5e8d0950.webp',
};

export const DEFAULT_SHUTTLE_IMAGES = {
  'la-fortuna-to-san-josé': '/images/shuttles/shuttle-cdd55cb1-b8bd-49c1-ae75-db8799290186.webp',
  'liberia-to-san-josé': '/images/shuttles/shuttle-ff415624-1b55-49c2-ace7-38c59cee3ca1.webp',
  'antigua-to-san-salvador': '/images/shuttles/shuttle-cbc4e609-03a8-43ca-93f5-d5578d296f61.webp',
  'el-tunco-to-antigua': '/images/shuttles/shuttle-ba19b243-3663-4db4-ab11-876295717ac0.webp',
};

export async function syncDatabaseImages() {
  try {
    // 1. Check and repair countries
    for (const [slug, imgFile] of Object.entries(DEFAULT_COUNTRY_IMAGES)) {
      const imgUrl = getImageUrl('countries', imgFile);
      await prepare(`
        UPDATE countries 
        SET image_url = ? 
        WHERE slug = ? AND (image_url IS NULL OR image_url LIKE '%placeholder%' OR image_url = '')
      `).run(imgUrl, slug);
    }

    // 2. Check and repair cities
    for (const [slug, imgFile] of Object.entries(DEFAULT_CITY_IMAGES)) {
      const imgUrl = getImageUrl('cities', imgFile);
      await prepare(`
        UPDATE cities 
        SET image_url = ? 
        WHERE slug = ? AND (image_url IS NULL OR image_url LIKE '%placeholder%' OR image_url = '')
      `).run(imgUrl, slug);
    }

    // 3. Check and repair predefined shuttles
    for (const [slug, imgUrl] of Object.entries(DEFAULT_SHUTTLE_IMAGES)) {
      await prepare(`
        UPDATE shuttles 
        SET image_url = ? 
        WHERE slug = ? AND (image_url IS NULL OR image_url LIKE '%placeholder%' OR image_url = '')
      `).run(imgUrl, slug);
    }

    // 4. Generate composite images for any remaining shuttles without valid image
    const shuttlesWithoutImage = await prepare(`
      SELECT s.id, s.slug, c1.image_url as origin_img, c2.image_url as dest_img
      FROM shuttles s
      LEFT JOIN cities c1 ON s.origin_city_id = c1.id
      LEFT JOIN cities c2 ON s.destination_city_id = c2.id
      WHERE s.image_url IS NULL OR s.image_url LIKE '%placeholder%' OR s.image_url = '' OR s.image_url LIKE '%/cities/%'
    `).all();

    for (const s of shuttlesWithoutImage) {
      if (s.origin_img && s.dest_img) {
        try {
          const generatedUrl = await generateShuttleImage(s.origin_img, s.dest_img);
          if (generatedUrl) {
            await prepare('UPDATE shuttles SET image_url = ? WHERE id = ?').run(generatedUrl, s.id);
          }
        } catch (err) {
          console.error(`Error generating shuttle banner for ${s.slug}:`, err);
        }
      }
    }

    // 5. Run thorough self-healing for all cities (detecting broken or missing disk files)
    await healMissingCityImages();
  } catch (err) {
    console.error('Error in syncDatabaseImages:', err);
  }
}

export function resolveCityFallbackImage(city) {
  if (!city) return '0a45d200-8afc-468a-a572-db3f8b37fdec.webp';

  const slug = (city.slug || '').toLowerCase().trim();
  const name = (city.name || '').toLowerCase().trim();
  const countrySlug = (city.country_slug || '').toLowerCase().trim();
  const countryName = (city.country_name || '').toLowerCase().trim();

  // 1. Direct slug match in DEFAULT_CITY_IMAGES
  if (DEFAULT_CITY_IMAGES[slug]) {
    return DEFAULT_CITY_IMAGES[slug];
  }

  // 2. Keyword match in name or slug for Salvadoran and popular destinations
  if (slug.includes('tunco') || name.includes('tunco')) return 'ea33d26b-81c3-4346-a173-e8649f02111a.webp';
  if (slug.includes('santa-ana') || name.includes('santa ana')) return '9b972527-384b-4567-94b0-226201b994fa.webp';
  if (slug.includes('suchitoto') || name.includes('suchitoto')) return '40b7bc4f-2d7f-495f-82e7-ff90f4c71d50.webp';
  if (slug.includes('salvador') || name.includes('salvador')) return '0a45d200-8afc-468a-a572-db3f8b37fdec.webp';
  if (slug.includes('zonte') || name.includes('zonte')) return 'city-el-zonte-sv.webp';
  if (slug.includes('juayua') || name.includes('juayua') || name.includes('juayúa')) return 'city-juayua-sv.webp';
  if (slug.includes('coatepeque') || name.includes('coatepeque')) return 'city-coatepeque-sv.webp';
  if (slug.includes('libertad') || name.includes('libertad')) return 'city-la-libertad-sv.webp';
  if (slug.includes('ataco') || name.includes('ataco')) return 'city-ataco-sv.webp';
  if (slug.includes('costa-del-sol') || name.includes('costa del sol')) return 'city-costa-del-sol-sv.webp';
  if (slug.includes('cuco') || (slug.includes('flores') && (countrySlug.includes('salvador') || countryName.includes('salvador')))) return 'city-el-zonte-sv.webp';

  // 3. Country-level fallback for El Salvador
  if (countrySlug === 'el-salvador' || countryName.includes('salvador')) {
    return '0a45d200-8afc-468a-a572-db3f8b37fdec.webp'; // San Salvador
  }

  // 4. Other country-level defaults
  if (countrySlug === 'costa-rica' || countryName.includes('costa')) return '34107515-6273-4ac1-b253-651ed7f5ffae.webp';
  if (countrySlug === 'guatemala' || countryName.includes('guatemala')) return '87482884-3c34-41dd-a048-fe833611d110.webp';
  if (countrySlug === 'nicaragua' || countryName.includes('nicaragua')) return '38071664-3768-4fdb-a122-8094435b16c5.webp';
  if (countrySlug === 'panama' || countryName.includes('panam')) return '12cb407b-425d-46ee-826b-03f2a55275dc.webp';

  return '0a45d200-8afc-468a-a572-db3f8b37fdec.webp';
}

export async function healMissingCityImages() {
  try {
    const cities = await prepare(`
      SELECT c.id, c.name, c.slug, c.image_url, c.country_id, co.slug as country_slug, co.name as country_name
      FROM cities c
      LEFT JOIN countries co ON c.country_id = co.id
    `).all();

    if (!cities || cities.length === 0) return;

    let repairedCount = 0;
    for (const city of cities) {
      let isBroken = false;

      if (!city.image_url || city.image_url.trim() === '' || city.image_url.includes('placeholder')) {
        isBroken = true;
      } else if (city.image_url.includes('/images/cities/')) {
        const filename = path.basename(city.image_url.split('?')[0]);
        const diskPath = path.join(IMAGES_DIR, 'cities', filename);
        const repoPath = path.join(repoImagesDir, 'cities', filename);

        const existsOnDisk = (fs.existsSync(diskPath) && fs.statSync(diskPath).size > 0) ||
                             (fs.existsSync(repoPath) && fs.statSync(repoPath).size > 0);

        if (!existsOnDisk) {
          // Check if it can be restored from image_storage in DB
          try {
            const stored = await prepare('SELECT data FROM image_storage WHERE filename = ?').get(filename);
            if (stored && stored.data) {
              ensureDir(path.join(IMAGES_DIR, 'cities'));
              fs.writeFileSync(diskPath, Buffer.from(stored.data, 'base64'));
              continue; // Restored successfully!
            }
          } catch (_) {}

          isBroken = true;
        }
      }

      if (isBroken) {
        const fallbackFile = resolveCityFallbackImage(city);
        const newUrl = `/images/cities/${fallbackFile}`;
        if (city.image_url !== newUrl) {
          console.log(`🔄 Auto-sanación: Restaurando imagen de ciudad "${city.name}" (${city.slug}): ${city.image_url || 'vacía'} -> ${newUrl}`);
          await prepare('UPDATE cities SET image_url = ? WHERE id = ?').run(newUrl, city.id);
          repairedCount++;
        }
      }
    }

    if (repairedCount > 0) {
      console.log(`✅ Auto-sanación de ciudades completada: ${repairedCount} imágenes recuperadas.`);
    } else {
      console.log('✅ Todas las ciudades tienen imágenes válidas en disco.');
    }
  } catch (err) {
    console.error('Error en healMissingCityImages:', err);
  }
}

export async function seedSampleBookings() {
  try {
    // Fix any legacy booking pointing to invalid shuttle_id 's1'
    const invalidBookings = await prepare("SELECT id FROM bookings WHERE shuttle_id = 's1'").all();
    if (invalidBookings.length > 0) {
      const firstShuttle = await prepare('SELECT id FROM shuttles LIMIT 1').get();
      if (firstShuttle) {
        await prepare("UPDATE bookings SET shuttle_id = ? WHERE shuttle_id = 's1'").run(firstShuttle.id);
      }
    }

    // Guarantee reservation #E9D24613 is preserved and present
    const existingUserBooking = await prepare('SELECT id FROM bookings WHERE id LIKE ?').get('e9d24613%');
    if (!existingUserBooking) {
      const antiguaShuttle = await prepare("SELECT id FROM shuttles WHERE slug = 'antigua-to-san-salvador' OR (name LIKE '%Antigua%' AND name LIKE '%Salvador%') LIMIT 1").get();
      if (antiguaShuttle) {
        await prepare(`
          INSERT INTO bookings (
            id, user_id, shuttle_id, date, pickup_location, dropoff_location,
            passenger_name, passenger_email, passenger_phone, seats,
            extra_luggage, total_price, status, payment_status, pickup_person_name
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          'e9d24613-0909-4000-8000-000000000001',
          null,
          antiguaShuttle.id,
          '2026-09-09',
          'Hotel Museo Spa Casa Santo Domingo - 3a Calle Oriente 28A, Antigua Guatemala',
          'Hostal La Zona - San Benito, Calle La Reforma',
          'Robero Orellana',
          'Jr_1209@outlook.com',
          '73687878',
          1,
          0,
          40,
          'pending',
          'pending',
          'Roberto Orellana'
        );
        console.log('✅ Reserva #E9D24613 garantizada en la base de datos.');
      }
    } else {
      await prepare("UPDATE bookings SET status = 'pending' WHERE id LIKE 'e9d24613%'").run();
    }

    // Repair any corrupted total_price from previous bug
    try {
      await prepare("UPDATE bookings SET total_price = 40, pickup_person_name = 'Roberto Orellana' WHERE total_price = 'Roberto Orellana'").run();
    } catch (e) {
      // Ignored if total_price column is strict numeric
    }

    const bookingCount = await prepare('SELECT COUNT(*) as count FROM bookings').get();
    if (bookingCount && Number(bookingCount.count) > 1) {
      return;
    }

    const shuttles = await prepare('SELECT id, name, price FROM shuttles').all();
    if (!shuttles || shuttles.length === 0) return;

    const insertBooking = prepare(`
      INSERT INTO bookings (
        id, user_id, shuttle_id, date, pickup_location, dropoff_location,
        passenger_name, passenger_email, passenger_phone, seats,
        extra_luggage, total_price, status, payment_status, pickup_person_name
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const sampleBookings = [
      {
        shuttleIndex: 0,
        date: '2026-09-10',
        pickup_location: 'Hotel Real InterContinental San José',
        dropoff_location: 'Tabacón Thermal Resort, La Fortuna',
        passenger_name: 'Carlos Mendoza',
        passenger_email: 'carlos.mendoza@gmail.com',
        passenger_phone: '+506 8834-5678',
        pickup_person_name: 'Carlos Mendoza',
        seats: 2,
        extra_luggage: 1,
        priceMultiplier: 2,
        extraFee: 15,
        status: 'confirmed',
        payment_status: 'paid'
      },
      {
        shuttleIndex: 1 % shuttles.length,
        date: '2026-09-12',
        pickup_location: 'Hotel Hilton Garden Inn Liberia Airport',
        dropoff_location: 'Hotel Presidente, San José',
        passenger_name: 'Emma Watson',
        passenger_email: 'emma.traveler@outlook.com',
        passenger_phone: '+1 415 555 2671',
        pickup_person_name: 'Emma Watson',
        seats: 1,
        extra_luggage: 0,
        priceMultiplier: 1,
        extraFee: 0,
        status: 'pending',
        payment_status: 'pending'
      },
      {
        shuttleIndex: 2 % shuttles.length,
        date: '2026-09-15',
        pickup_location: 'Hotel Casa Santo Domingo, Antigua Guatemala',
        dropoff_location: 'Hotel Barceló San Salvador',
        passenger_name: 'Alejandro Ramos',
        passenger_email: 'a.ramos@empresa.com',
        passenger_phone: '+503 7234-8901',
        pickup_person_name: 'Alejandro Ramos',
        seats: 3,
        extra_luggage: 2,
        priceMultiplier: 3,
        extraFee: 30,
        status: 'confirmed',
        payment_status: 'paid'
      },
      {
        shuttleIndex: 3 % shuttles.length,
        date: '2026-09-08',
        pickup_location: 'Boca Olas Resort Villas, El Tunco',
        dropoff_location: 'Hotel Los Pasos, Antigua Guatemala',
        passenger_name: 'Sophia Martinez',
        passenger_email: 'sophia.m@yahoo.com',
        passenger_phone: '+1 305 555 7890',
        pickup_person_name: 'Sophia Martinez',
        seats: 2,
        extra_luggage: 1,
        priceMultiplier: 2,
        extraFee: 20,
        status: 'completed',
        payment_status: 'paid'
      },
      {
        shuttleIndex: 0,
        date: '2026-09-20',
        pickup_location: 'Selina Hostel La Fortuna',
        dropoff_location: 'Aeropuerto Internacional Juan Santamaría (SJO)',
        passenger_name: 'David Schmidt',
        passenger_email: 'schmidt.david@posteo.de',
        passenger_phone: '+49 170 1234567',
        pickup_person_name: 'David Schmidt',
        seats: 1,
        extra_luggage: 0,
        priceMultiplier: 1,
        extraFee: 0,
        status: 'cancelled',
        payment_status: 'refunded'
      }
    ];

    for (const b of sampleBookings) {
      const shuttle = shuttles[b.shuttleIndex] || shuttles[0];
      const total = (shuttle.price * b.priceMultiplier) + b.extraFee;
      await insertBooking.run(
        uuidv4(),
        null,
        shuttle.id,
        b.date,
        b.pickup_location,
        b.dropoff_location,
        b.passenger_name,
        b.passenger_email,
        b.passenger_phone,
        b.seats,
        b.extra_luggage,
        total,
        b.status,
        b.payment_status,
        b.pickup_person_name
      );
    }
  } catch (err) {
    console.error('Error seeding sample bookings:', err);
  }
}

export async function seedSampleHostels() {
  try {
    const cities = await prepare('SELECT id, slug, name FROM cities').all();
    if (!cities || cities.length === 0) return;

    const cityMap = {};
    for (const c of cities) {
      cityMap[c.slug] = c.id;
    }

    const defaultHostels = [
      // --- COSTA RICA ---
      // La Fortuna
      { citySlug: 'la-fortuna', name: 'Selina La Fortuna', address: 'Calle 468, La Fortuna', phone: '+506 2479 7249' },
      { citySlug: 'la-fortuna', name: 'Arenal Backpackers Resort', address: '350m oeste de la Iglesia Católica, La Fortuna', phone: '+506 2479 7000' },
      { citySlug: 'la-fortuna', name: 'Hotel Los Lagos Spa & Resort', address: '6 km oeste del centro de La Fortuna', phone: '+506 2479 1000' },
      { citySlug: 'la-fortuna', name: 'Tabacón Thermal Resort & Spa', address: '13 km noroeste del centro de La Fortuna', phone: '+506 2519 1999' },
      
      // San José
      { citySlug: 'san-jose', name: 'Selina San José', address: 'Avenida 9, Calle 15, Barrio Amón', phone: '+506 4001 8501' },
      { citySlug: 'san-jose', name: 'Hotel Presidente San José', address: 'Avenida Central, Calle 7', phone: '+506 2010 0000' },
      { citySlug: 'san-jose', name: 'Stray Cat Hostel', address: 'Calle 20, Avenida 9, Barrio México', phone: '+506 8505 4505' },
      { citySlug: 'san-jose', name: 'Hotel Real InterContinental San José', address: 'Frente a Multiplaza Escazú', phone: '+506 2208 2100' },
      { citySlug: 'san-jose', name: 'Aeropuerto Internacional Juan Santamaría (SJO)', address: 'Alajuela, San José Area', phone: '+506 2437 2400' },

      // Monteverde
      { citySlug: 'monteverde', name: 'Selina Monteverde', address: 'Santa Elena, Monteverde', phone: '+506 2645 5109' },
      { citySlug: 'monteverde', name: 'Monteverde Backpackers', address: 'Centro de Santa Elena', phone: '+506 2645 5844' },
      { citySlug: 'monteverde', name: 'Hotel Belmar', address: '300m este de la Estación de Gasolina', phone: '+506 2645 5201' },

      // Tamarindo
      { citySlug: 'tamarindo', name: 'Selina Tamarindo', address: 'Playa Tamarindo, Guanacaste', phone: '+506 4001 8505' },
      { citySlug: 'tamarindo', name: 'Tamarindo Backpackers', address: 'Calle Los Jobos, Tamarindo', phone: '+506 2653 1184' },
      { citySlug: 'tamarindo', name: 'Hotel Diria Tamarindo', address: 'Playa Tamarindo Central', phone: '+506 2653 0031' },

      // Puerto Viejo
      { citySlug: 'puerto-viejo', name: 'Selina Puerto Viejo', address: 'Playa Cocles, Puerto Viejo', phone: '+506 4001 8503' },
      { citySlug: 'puerto-viejo', name: 'Tasty Dayz Hostel', address: 'Playa Cocles, 2km sur de Puerto Viejo', phone: '+506 2750 0623' },
      { citySlug: 'puerto-viejo', name: 'Hotel Banana Azul', address: 'Playa Negra, Puerto Viejo', phone: '+506 2750 0480' },

      // Liberia
      { citySlug: 'liberia', name: 'Hotel Hilton Garden Inn Liberia Airport', address: 'Frente a Aeropuerto LIR', phone: '+506 2690 8888' },
      { citySlug: 'liberia', name: 'Hotel Boyeros', address: 'Entrada a Liberia, Carretera Interamericana', phone: '+506 2666 0722' },
      { citySlug: 'liberia', name: 'Aeropuerto Internacional de Guanacaste (LIR)', address: 'Liberia, Guanacaste', phone: '+506 2668 1010' },

      // --- GUATEMALA ---
      // Antigua Guatemala
      { citySlug: 'antigua-guatemala', name: 'Hotel Museo Spa Casa Santo Domingo', address: '3a Calle Oriente 28A, Antigua Guatemala', phone: '+502 7820 1220' },
      { citySlug: 'antigua-guatemala', name: 'Selina Antigua', address: '6a Avenida Norte #43, Antigua Guatemala', phone: '+502 7832 9494' },
      { citySlug: 'antigua-guatemala', name: 'Tropicana Hostel', address: '6a Calle Poniente #2, Antigua Guatemala', phone: '+502 7832 0462' },
      { citySlug: 'antigua-guatemala', name: 'Somos Hostel', address: '4a Avenida Norte #11, Antigua Guatemala', phone: '+502 7832 1530' },

      // Flores Petén
      { citySlug: 'flores-peten', name: 'Los Amigos Hostel Flores', address: 'Calle Central, Isla de Flores', phone: '+502 7867 5202' },
      { citySlug: 'flores-peten', name: 'Hotel Isla de Flores', address: 'Avenida La Reforma, Flores', phone: '+502 7867 5178' },
      { citySlug: 'flores-peten', name: 'Hotel Casona del Lago', address: 'Calle 30 de Junio, Flores', phone: '+502 7867 5110' },

      // Panajachel
      { citySlug: 'panajachel', name: 'Selina Atitlán', address: 'Calle del Embarcadero, Panajachel', phone: '+502 7762 0262' },
      { citySlug: 'panajachel', name: 'Dreamboat Hostel', address: 'Calle de los Árboles, Panajachel', phone: '+502 7762 1445' },
      { citySlug: 'panajachel', name: 'Hotel Posada de Don Rodrigo', address: 'Final Calle Santander, Panajachel', phone: '+502 7762 2326' },

      // Quetzaltenango
      { citySlug: 'quetzaltenango', name: 'Kasa Kiwi Hostel & Rooftop', address: '9a Avenida 8-44, Zona 1, Xela', phone: '+502 7761 4410' },
      { citySlug: 'quetzaltenango', name: 'Casa Morasan Hostel', address: '12 Avenida 3-03, Zona 1, Xela', phone: '+502 7765 1900' },
      { citySlug: 'quetzaltenango', name: 'Hotel Pension Bonifaz', address: '4a Calle 10-50, Zona 1, Xela', phone: '+502 7765 1111' },

      // Guatemala City
      { citySlug: 'guatemala-city', name: 'Hostal Los Volcanes', address: 'Avenida Hincapié 10-25, Zona 13 (Aeropuerto)', phone: '+502 2261 3040' },
      { citySlug: 'guatemala-city', name: 'Hotel Barceló Guatemala City', address: '7a Avenida 15-45, Zona 9', phone: '+502 2378 9999' },
      { citySlug: 'guatemala-city', name: 'Hotel Real InterContinental Guatemala', address: '14 Calle 2-51, Zona 10', phone: '+502 2413 4444' },

      // --- EL SALVADOR ---
      // El Tunco
      { citySlug: 'el-tunco', name: 'Boca Olas Resort Villas', address: 'Playa El Tunco, Tamanique', phone: '+503 2389 6300' },
      { citySlug: 'el-tunco', name: 'Papaya Lodge Hostel', address: 'Calle Principal El Tunco', phone: '+503 2389 6231' },
      { citySlug: 'el-tunco', name: 'Mopelia Hostel & Bar', address: 'Playa El Tunco', phone: '+503 2389 6110' },

      // Santa Ana
      { citySlug: 'santa-ana', name: 'Hostal Casa Verde Santa Ana', address: '7a Calle Poniente entre 8a y 10a Av Sur', phone: '+503 2440 4055' },
      { citySlug: 'santa-ana', name: 'Hotel Tolteka Plaza', address: 'Avenida 15 de Septiembre, Santa Ana', phone: '+503 2440 3000' },
      { citySlug: 'santa-ana', name: 'Hostal Velvet Santa Ana', address: 'Calle Libertad Oriente, Santa Ana', phone: '+503 2441 2280' },

      // San Salvador
      { citySlug: 'san-salvador', name: 'Hotel Barceló San Salvador', address: 'Boulevard Sergio Vieira de Mello, San Salvador', phone: '+503 2268 4545' },
      { citySlug: 'san-salvador', name: 'Hostal La Zona', address: 'San Benito, Calle La Reforma #158', phone: '+503 2223 9090' },
      { citySlug: 'san-salvador', name: 'Hotel Real InterContinental San Salvador', address: 'Boulevard de los Héroes', phone: '+503 2211 3333' },

      // Suchitoto
      { citySlug: 'suchitoto', name: 'Los Almendros de San Lorenzo', address: '4a Calle Poniente #2B, Suchitoto', phone: '+503 2335 1200' },
      { citySlug: 'suchitoto', name: 'Hostal El Tejado', address: 'Final 3a Avenida Norte, Suchitoto', phone: '+503 2335 1769' },
      { citySlug: 'suchitoto', name: 'Hotel Posada de Suchitlán', address: 'Final 4a Calle Poniente, Suchitoto', phone: '+503 2335 1064' },

      // --- NICARAGUA ---
      // Granada
      { citySlug: 'granada', name: 'Selina Granada', address: 'Costado Oeste del Parque Central, Granada', phone: '+505 2552 2335' },
      { citySlug: 'granada', name: 'Hotel Plaza Colón', address: 'Frente al Parque Central, Granada', phone: '+505 2552 8484' },
      { citySlug: 'granada', name: 'Hostal Oasis Granada', address: 'Calle Estrada #109, Granada', phone: '+505 2552 8006' },

      // León
      { citySlug: 'leon', name: 'ViaVia Hostel León', address: 'Frente a Iglesia La Merced, León', phone: '+505 2311 6147' },
      { citySlug: 'leon', name: 'Bigfoot Hostel León', address: 'De la Iglesia San Sebastián 1/2c al norte', phone: '+505 2311 4267' },
      { citySlug: 'leon', name: 'Hotel El Convento', address: 'Frente a Iglesia San Francisco, León', phone: '+505 2311 7053' },

      // San Juan del Sur
      { citySlug: 'san-juan-del-sur', name: 'Selina Maderas', address: 'Playa Maderas, San Juan del Sur', phone: '+505 2568 2000' },
      { citySlug: 'san-juan-del-sur', name: 'Pachamama Hostel', address: 'Costado Norte del Mercado, SJDS', phone: '+505 2568 2210' },
      { citySlug: 'san-juan-del-sur', name: 'Hotel Victoriano', address: 'Frente al Mar, San Juan del Sur', phone: '+505 2568 2110' },

      // Managua
      { citySlug: 'managua', name: 'Managua Backpackers Inn', address: 'De la Rotonda El Güegüense 1c sur', phone: '+505 2270 4100' },
      { citySlug: 'managua', name: 'Hotel Real InterContinental Metrocentro', address: 'Frente a Centro Comercial Metrocentro', phone: '+505 2276 8989' },
      { citySlug: 'managua', name: 'Hotel Hyatt Place Managua', address: 'Km 8.5 Carretera a Masaya', phone: '+505 2253 8200' },

      // --- PANAMÁ ---
      // Bocas del Toro
      { citySlug: 'bocas-del-toro', name: 'Selina Bocas del Toro', address: 'Isla Colón, Calle 1ra, Bocas del Toro', phone: '+507 836 7840' },
      { citySlug: 'bocas-del-toro', name: 'Bambuda Lodge', address: 'Isla Solarte, Bocas del Toro', phone: '+507 6780 4321' },
      { citySlug: 'bocas-del-toro', name: 'Skully\'s House Hostel', address: 'Playa Big Creek, Isla Colón', phone: '+507 6890 1234' },

      // Boquete
      { citySlug: 'boquete', name: 'Selina Boquete', address: 'Avenida Central, Bajo Boquete', phone: '+507 836 7842' },
      { citySlug: 'boquete', name: 'Bambuda Castle', address: 'Alto Boquete, Chiriquí', phone: '+507 720 2230' },
      { citySlug: 'boquete', name: 'Hostel Mamallena Boquete', address: 'Detrás de la Iglesia Católica, Boquete', phone: '+507 720 1260' },

      // Panama City
      { citySlug: 'panama-city', name: 'Selina Casco Viejo', address: 'Calle 12 Este y Calle B, Casco Antiguo', phone: '+507 836 7830' },
      { citySlug: 'panama-city', name: 'Luna\'s Castle Hostel', address: 'Calle 9na, Casco Viejo', phone: '+507 262 1540' },
      { citySlug: 'panama-city', name: 'Hotel Riu Plaza Panamá', address: 'Calle 50 con 53 Este, Marbella', phone: '+507 378 9000' },

      // --- MÉXICO ---
      // Palenque
      { citySlug: 'palenque', name: 'Cabañas Kin Balam Palenque', address: 'Carretera a las Ruinas Km 4.5', phone: '+52 916 345 1478' },
      { citySlug: 'palenque', name: 'Hotel Maya Tulipanes', address: 'Calle Cañada #6, Palenque', phone: '+52 916 345 0201' },
      { citySlug: 'palenque', name: 'Yaxkin Hostel Palenque', address: 'Calle Prolongación Jiménez, Palenque', phone: '+52 916 345 2330' },

      // San Cristóbal de las Casas
      { citySlug: 'san-cristobal-de-las-casas', name: 'Hostal Puerta Vieja', address: 'Calle Real de Guadalupe #74', phone: '+52 967 678 1200' },
      { citySlug: 'san-cristobal-de-las-casas', name: 'Casa de las Flores', address: 'Calle Real de Mexicanos #16', phone: '+52 967 678 4560' },
      { citySlug: 'san-cristobal-de-las-casas', name: 'Hotel Diego de Mazariegos', address: 'Calle 5 de Febrero #1', phone: '+52 967 678 0833' },

      // --- BELICE ---
      // Belize City
      { citySlug: 'belize-city', name: 'The Red Hut Inn', address: '102 Bella Vista, Belize City', phone: '+501 223 2574' },
      { citySlug: 'belize-city', name: 'Radisson Fort George Hotel', address: '2 Marine Parade, Belize City', phone: '+501 223 3333' },
      { citySlug: 'belize-city', name: 'Belcove Hotel', address: '9 Regent Street West, Belize City', phone: '+501 227 3016' },

      // San Ignacio
      { citySlug: 'san-ignacio', name: 'The Old House Hostel', address: '30 Burns Avenue, San Ignacio', phone: '+501 628 3223' },
      { citySlug: 'san-ignacio', name: 'Bella\'s Backpackers', address: '4 Galvez Street, San Ignacio', phone: '+501 804 2259' },
      { citySlug: 'san-ignacio', name: 'Cahal Pech Village Resort', address: 'Cahal Pech Hill, San Ignacio', phone: '+501 824 3740' },

      // --- HONDURAS ---
      // Copán Ruinas
      { citySlug: 'copan-ruinas', name: 'Hotel Marina Copán', address: 'Barrio El Centro, Copán Ruinas', phone: '+504 2651 4070' },
      { citySlug: 'copan-ruinas', name: 'Iguana Azul Hostel', address: 'Costado sur de la Escuela, Copán', phone: '+504 2651 4220' },
      { citySlug: 'copan-ruinas', name: 'Hotel Don Udo\'s', address: 'Calle de los Hoteles, Copán Ruinas', phone: '+504 2651 4533' },

      // La Ceiba
      { citySlug: 'la-ceiba', name: 'Hostel 1877 La Ceiba', address: 'Avenida San Isidro, La Ceiba', phone: '+504 2442 1877' },
      { citySlug: 'la-ceiba', name: 'Hotel Quinta Real', address: 'Frente al Mar, La Ceiba', phone: '+504 2440 3311' },
      { citySlug: 'la-ceiba', name: 'Hotel Partenon Beach', address: 'Playa de los Maestros, La Ceiba', phone: '+504 2443 0434' },
    ];

    const insertHostel = prepare(`
      INSERT INTO hostels (id, name, city_id, address, phone)
      VALUES (?, ?, ?, ?, ?)
    `);

    for (const h of defaultHostels) {
      const cityId = cityMap[h.citySlug];
      if (cityId) {
        const exists = await prepare('SELECT id FROM hostels WHERE name = ? AND city_id = ?').get(h.name, cityId);
        if (!exists) {
          await insertHostel.run(uuidv4(), h.name, cityId, h.address, h.phone);
        }
      }
    }
    console.log('✅ Hostales de todas las ciudades sincronizados con éxito.');
  } catch (err) {
    console.error('Error seeding hostels:', err);
  }
}

export async function seedDefaultSettings() {
  try {
    const { DEFAULT_SETTINGS } = await import('./utils/mailer.js');
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      const existing = await prepare('SELECT id, value FROM settings WHERE key = ?').get(key);
      if (!existing) {
        await prepare('INSERT INTO settings (id, key, value) VALUES (?, ?, ?)').run(uuidv4(), key, value);
      } else if ((!existing.value || !String(existing.value).trim()) && value) {
        await prepare('UPDATE settings SET value = ? WHERE key = ?').run(value, key);
      }
    }
    console.log('✅ Configuración por defecto verificada.');
  } catch (err) {
    console.error('Error seeding default settings:', err);
  }
}

export async function seedSampleReviews() {
  try {
    const existing = await prepare('SELECT COUNT(*) as count FROM reviews').get();
    if (existing && Number(existing.count) > 0) {
      return;
    }

    const shuttles = await prepare('SELECT id, slug, name FROM shuttles').all();
    if (!shuttles || shuttles.length === 0) return;

    const { recalculateShuttleRating } = await import('./routes/reviews.js');

    const sampleReviewsData = [
      {
        slugMatch: 'antigua-to-san-salvador',
        reviews: [
          { name: 'Sarah Jenkins', email: 'sarah.j@traveler.com', rating: 5, comment: 'Excelente experiencia de Antigua a San Salvador. El chofer fue muy puntual y nos ayudó con todo el trámite migratorio en la frontera. La van con aire acondicionado perfecto.' },
          { name: 'Mateo Gómez', email: 'mateo.gomez@gmail.com', rating: 5, comment: 'Muy cómodo y seguro. Salimos a tiempo y llegamos directo a nuestro hotel en San Benito sin contratiempos. 100% recomendado para mochileros y turistas.' },
          { name: 'Claire Dupont', email: 'c.dupont@voyage.fr', rating: 4, comment: 'Very smooth ride between Guatemala and El Salvador. Driver was courteous and drove safely through the mountains.' },
        ],
      },
      {
        slugMatch: 'la-fortuna-to-san-josé',
        reviews: [
          { name: 'David Miller', email: 'dmiller@outlook.com', rating: 5, comment: 'El servicio puerta a puerta en Costa Rica es inmejorable. Nos recogieron en el lobby del hotel en La Fortuna y nos dejaron directo en el aeropuerto SJO.' },
          { name: 'Elena Fernández', email: 'elena.f@hotmail.com', rating: 5, comment: 'Excelente servicio, van moderna, limpia y con Wi-Fi funcionando todo el trayecto. El chofer Carlos fue súper amable.' },
        ],
      },
      {
        slugMatch: 'el-tunco-to-antigua',
        reviews: [
          { name: 'Lucas Meyer', email: 'lucas.m@gmail.com', rating: 5, comment: 'Salida temprano muy eficiente. Cruzamos la frontera sin filas y llegamos a Antigua antes del mediodía con todo el día por delante para recorrer la ciudad.' },
          { name: 'Andrea Romero', email: 'andrea.romero@gmail.com', rating: 4, comment: 'Buen viaje, asientos reclinables y buena música. Una gran alternativa al transporte público.' },
        ],
      },
      {
        slugMatch: 'tamarindo-to-monteverde',
        reviews: [
          { name: 'Jessica Taylor', email: 'jess.taylor@gmail.com', rating: 5, comment: 'Great transfer from the beach to the cloud forest! Spectacular mountain views and safe driving.' },
        ],
      },
      {
        slugMatch: 'granada-to-león',
        reviews: [
          { name: 'Carlos Morales', email: 'cmorales@viajes.com', rating: 5, comment: 'Rápido, puntual y muy cómodo para viajar entre las ciudades coloniales de Nicaragua. Súper recomendado.' },
        ],
      },
    ];

    const insertReview = prepare(`
      INSERT INTO reviews (id, shuttle_id, user_name, user_email, rating, comment, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'approved', CURRENT_TIMESTAMP)
    `);

    for (const group of sampleReviewsData) {
      const shuttle = shuttles.find((s) => s.slug === group.slugMatch || s.slug.includes(group.slugMatch)) || shuttles[0];
      if (shuttle) {
        for (const rev of group.reviews) {
          await insertReview.run(uuidv4(), shuttle.id, rev.name, rev.email, rev.rating, rev.comment);
        }
        await recalculateShuttleRating(shuttle.id);
      }
    }

    // Ensure all shuttles have updated ratings
    for (const s of shuttles) {
      await recalculateShuttleRating(s.id);
    }

    console.log('✅ Reseñas de demostración sembradas y puntuaciones calculadas con éxito.');
  } catch (err) {
    console.error('Error seeding sample reviews:', err);
  }
}

export async function seedData() {
  const userCount = await prepare('SELECT COUNT(*) as count FROM users').get();
  if (userCount && Number(userCount.count) > 0) {
    await syncDatabaseImages();
    await seedSampleBookings();
    await seedSampleHostels();
    await seedDefaultSettings();
    await seedSampleReviews();
    return;
  }

  const adminPassword = bcrypt.hashSync('admin123', 10);
  const userPassword = bcrypt.hashSync('user123', 10);

  await prepare(`INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)`).run(
    uuidv4(), 'Admin User', 'admin@trailexplorer.com', adminPassword, 'admin'
  );
  await prepare(`INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)`).run(
    uuidv4(), 'Demo User', 'user@example.com', userPassword, 'user'
  );

  const countries = [
    { id: uuidv4(), name: 'Costa Rica', slug: 'costa-rica', description: 'Rainforests, volcanoes, beaches, wildlife and unforgettable adventures.', image: DEFAULT_COUNTRY_IMAGES['costa-rica'] },
    { id: uuidv4(), name: 'Guatemala', slug: 'guatemala', description: 'Volcanoes, Mayan ruins, colonial cities and lake escapes.', image: DEFAULT_COUNTRY_IMAGES['guatemala'] },
    { id: uuidv4(), name: 'El Salvador', slug: 'el-salvador', description: 'Beaches, surfing, cultural towns and natural wonders.', image: DEFAULT_COUNTRY_IMAGES['el-salvador'] },
    { id: uuidv4(), name: 'Nicaragua', slug: 'nicaragua', description: 'Colonial cities, volcanoes, lakes and authentic culture.', image: DEFAULT_COUNTRY_IMAGES['nicaragua'] },
    { id: uuidv4(), name: 'Panamá', slug: 'panama', description: 'Canals, beaches, rainforests and biodiversity.', image: DEFAULT_COUNTRY_IMAGES['panama'] },
    { id: uuidv4(), name: 'México', slug: 'mexico', description: 'Ancient ruins, beaches, colonial cities and rich culture.', image: DEFAULT_COUNTRY_IMAGES['mexico'] },
    { id: uuidv4(), name: 'Belice', slug: 'belize', description: 'Barrier reef, Mayan ruins and Caribbean charm.', image: DEFAULT_COUNTRY_IMAGES['belize'] },
    { id: uuidv4(), name: 'Honduras', slug: 'honduras', description: 'Mayan ruins, Caribbean islands and natural parks.', image: DEFAULT_COUNTRY_IMAGES['honduras'] },
  ];

  const insertCountry = prepare(`INSERT INTO countries (id, name, slug, description, image_url) VALUES (?, ?, ?, ?, ?)`);
  for (const c of countries) {
    await insertCountry.run(c.id, c.name, c.slug, c.description, getImageUrl('countries', c.image));
  }

  const citiesData = {
    'costa-rica': [
      { name: 'La Fortuna', slug: 'la-fortuna', description: 'Arenal Volcano, hot springs, waterfalls', image: DEFAULT_CITY_IMAGES['la-fortuna'] },
      { name: 'Monteverde', slug: 'monteverde', description: 'Cloud forests, wildlife, eco-adventures', image: DEFAULT_CITY_IMAGES['monteverde'] },
      { name: 'San José', slug: 'san-jose', description: 'Museums, markets, cultural experiences', image: DEFAULT_CITY_IMAGES['san-jose'] },
      { name: 'Tamarindo', slug: 'tamarindo', description: 'Beaches, surfing, sunsets', image: DEFAULT_CITY_IMAGES['tamarindo'] },
      { name: 'Puerto Viejo', slug: 'puerto-viejo', description: 'Caribbean beaches, wildlife, surfing', image: DEFAULT_CITY_IMAGES['puerto-viejo'] },
      { name: 'Liberia', slug: 'liberia', description: 'Colonial charm, gateway to Guanacaste beaches', image: DEFAULT_CITY_IMAGES['liberia'] },
    ],
    'guatemala': [
      { name: 'Antigua Guatemala', slug: 'antigua-guatemala', description: 'Colonial streets, volcano views, ruins', image: DEFAULT_CITY_IMAGES['antigua-guatemala'] },
      { name: 'Flores Petén', slug: 'flores-peten', description: 'Mayan ruins, lake views, jungle adventures', image: DEFAULT_CITY_IMAGES['flores-peten'] },
      { name: 'Panajachel', slug: 'panajachel', description: 'Lake Atitlán views, volcanic landscapes', image: DEFAULT_CITY_IMAGES['panajachel'] },
      { name: 'Quetzaltenango', slug: 'quetzaltenango', description: 'Highland culture, volcano hikes', image: DEFAULT_CITY_IMAGES['quetzaltenango'] },
      { name: 'Guatemala City', slug: 'guatemala-city', description: 'Historic plazas, museums, markets', image: DEFAULT_CITY_IMAGES['guatemala-city'] },
    ],
    'el-salvador': [
      { name: 'El Tunco', slug: 'el-tunco', description: 'Beach surfing, sunsets, nightlife', image: DEFAULT_CITY_IMAGES['el-tunco'] },
      { name: 'Santa Ana', slug: 'santa-ana', description: 'Volcano hikes, colonial architecture', image: DEFAULT_CITY_IMAGES['santa-ana'] },
      { name: 'San Salvador', slug: 'san-salvador', description: 'Museums, markets, urban culture', image: DEFAULT_CITY_IMAGES['san-salvador'] },
      { name: 'Suchitoto', slug: 'suchitoto', description: 'Artisanal town, lake views', image: DEFAULT_CITY_IMAGES['suchitoto'] },
    ],
    'nicaragua': [
      { name: 'Granada', slug: 'granada', description: 'Colonial architecture, lake views', image: DEFAULT_CITY_IMAGES['granada'] },
      { name: 'León', slug: 'leon', description: 'Volcano hikes, colonial streets', image: DEFAULT_CITY_IMAGES['leon'] },
      { name: 'San Juan del Sur', slug: 'san-juan-del-sur', description: 'Beaches, surfing, sunsets', image: DEFAULT_CITY_IMAGES['san-juan-del-sur'] },
      { name: 'Managua', slug: 'managua', description: 'Capital city, lakeside', image: DEFAULT_CITY_IMAGES['managua'] },
    ],
    'panama': [
      { name: 'Bocas del Toro', slug: 'bocas-del-toro', description: 'Caribbean islands, snorkeling', image: DEFAULT_CITY_IMAGES['bocas-del-toro'] },
      { name: 'Boquete', slug: 'boquete', description: 'Coffee farms, cloud forests', image: DEFAULT_CITY_IMAGES['boquete'] },
      { name: 'Panama City', slug: 'panama-city', description: 'Modern city, Canal, historic Casco Viejo', image: DEFAULT_CITY_IMAGES['panama-city'] },
    ],
    'mexico': [
      { name: 'Palenque', slug: 'palenque', description: 'Mayan ruins, jungle, waterfalls', image: DEFAULT_CITY_IMAGES['palenque'] },
      { name: 'San Cristóbal de las Casas', slug: 'san-cristobal-de-las-casas', description: 'Colonial city, indigenous culture', image: DEFAULT_CITY_IMAGES['san-cristobal-de-las-casas'] },
    ],
    'belize': [
      { name: 'Belize City', slug: 'belize-city', description: 'Caribbean culture, historic sites', image: DEFAULT_CITY_IMAGES['belize-city'] },
      { name: 'San Ignacio', slug: 'san-ignacio', description: 'Mayan ruins, caves, adventure', image: DEFAULT_CITY_IMAGES['san-ignacio'] },
    ],
    'honduras': [
      { name: 'Copán Ruinas', slug: 'copan-ruinas', description: 'Mayan ruins, archaeological site', image: DEFAULT_CITY_IMAGES['copan-ruinas'] },
      { name: 'La Ceiba', slug: 'la-ceiba', description: 'Gateway to islands, nature', image: DEFAULT_CITY_IMAGES['la-ceiba'] },
    ],
  };

  const insertCity = prepare(`INSERT INTO cities (id, name, slug, country_id, description, image_url) VALUES (?, ?, ?, ?, ?, ?)`);
  const citiesMap = {};

  for (const country of countries) {
    const countryCities = citiesData[country.slug] || [];
    for (const city of countryCities) {
      const cityId = uuidv4();
      const imgUrl = getImageUrl('cities', city.image);
      citiesMap[city.slug] = { id: cityId, countryId: country.id, imageUrl: imgUrl };
      await insertCity.run(cityId, city.name, city.slug, country.id, city.description, imgUrl);
    }
  }

  const shuttles = [
    { 
      name: 'La Fortuna to Monteverde', 
      origin: 'la-fortuna', 
      dest: 'monteverde', 
      price: 59, 
      duration: 4, 
      schedule: '8:00 AM', 
      availability: 'Every day',
      availabilityDays: [0,1,2,3,4,5,6],
      type: 'local', 
      desc: 'Easy door-to-door transportation from La Fortuna to Monteverde. Travel through the beautiful Costa Rican countryside.',
      included: 'Air conditioning, Door-to-door service, Free WiFi',
      toBring: 'Book or Kindle, Headphones, Water, Camera',
      luggagePolicy: '1 backpack and 1 carry-on per person',
      luggageOptions: JSON.stringify([{ name: 'Extra Bag', price: 15 }]),
      pickupInfo: 'Pickup from your hotel in La Fortuna area.\nMeet your driver at the lobby 15 minutes before departure.',
      cancellationPolicy: 'Free cancellation up to 24 hours before departure.',
      operator: 'Trail Explorer Partner',
      petsAllowed: 1,
      image: null
    },
    { 
      name: 'La Fortuna to San José', 
      origin: 'la-fortuna', 
      dest: 'san-jose', 
      price: 59, 
      duration: 4, 
      schedule: '8:00 AM, 1:00 PM', 
      availability: 'Every day',
      availabilityDays: [0,1,2,3,4,5,6],
      type: 'local', 
      desc: 'Comfortable shuttle from La Fortuna to San José. Perfect for connecting flights or city exploration.',
      included: 'Air conditioning, Door-to-door service, Free WiFi',
      toBring: 'Book or Kindle, Headphones, Water',
      luggagePolicy: '1 backpack and 1 carry-on per person',
      luggageOptions: JSON.stringify([{ name: 'Extra Bag', price: 15 }, { name: 'Surfboard', price: 25 }]),
      pickupInfo: 'Pickup from La Fortuna hotels between 7:30-8:00 AM.\nDrop-off at Juan Santamaría Airport and San José hotels.',
      cancellationPolicy: 'Free cancellation up to 24 hours before departure.',
      operator: 'Trail Explorer Partner',
      petsAllowed: 0,
      image: DEFAULT_SHUTTLE_IMAGES['la-fortuna-to-san-josé']
    },
    { 
      name: 'Liberia to San José', 
      origin: 'liberia', 
      dest: 'san-jose', 
      price: 54, 
      duration: 4, 
      schedule: '9:15 AM, 3:15 PM', 
      availability: 'Every day',
      availabilityDays: [0,1,2,3,4,5,6],
      type: 'local', 
      desc: 'Scenic route from Liberia to San José. Great option for airport transfers.',
      included: 'Air conditioning, Door-to-door service',
      toBring: 'Headphones, Water, Light clothing',
      luggagePolicy: '1 backpack and 1 carry-on per person',
      luggageOptions: JSON.stringify([{ name: 'Extra Bag', price: 15 }]),
      pickupInfo: 'Pickup from Liberia International Airport and hotels.\nDrop-off at Juan Santamaría Airport and San José.',
      cancellationPolicy: 'Free cancellation up to 24 hours before departure.',
      operator: 'Trail Explorer Partner',
      petsAllowed: 1,
      image: DEFAULT_SHUTTLE_IMAGES['liberia-to-san-josé']
    },
    { 
      name: 'Tamarindo to Monteverde', 
      origin: 'tamarindo', 
      dest: 'monteverde', 
      price: 59, 
      duration: 4.5, 
      schedule: '7:45 AM', 
      availability: 'Every day',
      availabilityDays: [0,1,2,3,4,5,6],
      type: 'local', 
      desc: 'Beach to cloud forest shuttle. Experience the diversity of Costa Rica!',
      included: 'Air conditioning, Door-to-door service, Snacks',
      toBring: 'Book or Kindle, Layers of clothing, Camera, Water',
      luggagePolicy: '1 backpack and 1 carry-on per person',
      luggageOptions: JSON.stringify([{ name: 'Extra Bag', price: 15 }, { name: 'Surfboard', price: 25 }, { name: 'Bicycle', price: 35 }]),
      pickupInfo: 'Beach area hotel pickup starting at 7:00 AM.\nArrival at Monteverde around 12:00 PM.',
      cancellationPolicy: 'Free cancellation up to 24 hours before departure.',
      operator: 'Trail Explorer Partner',
      petsAllowed: 0,
      image: null
    },
    { 
      name: 'Antigua to San Salvador', 
      origin: 'antigua-guatemala', 
      dest: 'san-salvador', 
      price: 40, 
      duration: 7, 
      schedule: '9:00 AM', 
      availability: 'Every day',
      type: 'international', 
      desc: 'Cross-border shuttle from Antigua Guatemala to San Salvador. Comfortable international travel.',
      included: 'Air conditioning, Border assistance, Water',
      toBring: 'Passport, Headphones, Snacks, Layers of clothing',
      luggagePolicy: '1 backpack and 1 carry-on per person. International luggage fees may apply.',
      luggageOptions: JSON.stringify([{ name: 'Extra Bag', price: 20 }, { name: 'Oversized Bag', price: 35 }]),
      pickupInfo: 'Hotel pickup in Antigua Guatemala.\nBorder crossing at La Hachadura.\nDrop-off at San Salvador hotels and bus terminal.',
      cancellationPolicy: 'Free cancellation up to 48 hours before departure.',
      operator: 'International Shuttle Co.',
      petsAllowed: 0,
      image: DEFAULT_SHUTTLE_IMAGES['antigua-to-san-salvador']
    },
    { 
      name: 'El Tunco to Antigua', 
      origin: 'el-tunco', 
      dest: 'antigua-guatemala', 
      price: 35, 
      duration: 5, 
      schedule: '3:00 AM', 
      availability: 'Every day',
      type: 'international', 
      desc: 'Beach to colonial city shuttle. Early morning departure for a full day in Antigua.',
      included: 'Air conditioning, Border assistance, Water',
      toBring: 'Passport, Towel, Sunscreen, Change of clothes',
      luggagePolicy: '1 backpack and 1 carry-on per person',
      luggageOptions: JSON.stringify([{ name: 'Extra Bag', price: 20 }, { name: 'Surfboard', price: 30 }]),
      pickupInfo: 'Beach area pickup in El Tunco.\nBorder crossing at La Hachadura.\nArrival in Antigua Guatemala by 8:00 AM.',
      cancellationPolicy: 'Free cancellation up to 48 hours before departure.',
      operator: 'International Shuttle Co.',
      petsAllowed: 0,
      image: DEFAULT_SHUTTLE_IMAGES['el-tunco-to-antigua']
    },
    { 
      name: 'Monteverde to La Fortuna', 
      origin: 'monteverde', 
      dest: 'la-fortuna', 
      price: 59, 
      duration: 4, 
      schedule: '8:00 AM', 
      availability: 'Every day',
      availabilityDays: [0,1,2,3,4,5,6],
      type: 'local', 
      desc: 'Cloud forest to volcano region shuttle. See two of Costa Rica\'s highlights in one trip!',
      included: 'Air conditioning, Door-to-door service, Free WiFi',
      toBring: 'Book or Kindle, Headphones, Water, Camera',
      luggagePolicy: '1 backpack and 1 carry-on per person',
      luggageOptions: JSON.stringify([{ name: 'Extra Bag', price: 15 }]),
      pickupInfo: 'Pickup from Monteverde hotels and hostels.\nScenic drive through the mountains.\nDrop-off at La Fortuna area accommodations.',
      cancellationPolicy: 'Free cancellation up to 24 hours before departure.',
      operator: 'Trail Explorer Partner',
      petsAllowed: 1,
      image: null
    },
    { 
      name: 'Granada to León', 
      origin: 'granada', 
      dest: 'leon', 
      price: 25, 
      duration: 2, 
      schedule: '10:00 AM', 
      availability: 'Every day',
      availabilityDays: [0,1,2,3,4,5,6],
      type: 'local', 
      desc: 'Colonial cities shuttle. Perfect day trip between Nicaragua\'s historic cities.',
      included: 'Air conditioning, Door-to-door service',
      toBring: 'Camera, Hat, Sunscreen, Water',
      luggagePolicy: '1 backpack and 1 carry-on per person',
      luggageOptions: JSON.stringify([{ name: 'Extra Bag', price: 10 }]),
      pickupInfo: 'Hotel pickup in Granada.\nScenic route through Masaya.\nDrop-off at León hotels.',
      cancellationPolicy: 'Free cancellation up to 24 hours before departure.',
      operator: 'Nicaragua Shuttle Services',
      petsAllowed: 1,
      image: null
    },
  ];

  const insertShuttle = prepare(`
    INSERT INTO shuttles (id, name, slug, origin_city_id, destination_city_id, price, duration_hours, schedule, availability, availability_days, service_type, description, included, to_bring, luggage_policy, luggage_options, pickup_info, cancellation_policy, operator, pets_allowed, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const s of shuttles) {
    const originCity = citiesMap[s.origin];
    const destCity = citiesMap[s.dest];
    if (originCity && destCity) {
      const shuttleId = uuidv4();
      let shuttleImage = s.image;
      
      if (!shuttleImage && originCity.imageUrl && destCity.imageUrl) {
        try {
          shuttleImage = await generateShuttleImage(originCity.imageUrl, destCity.imageUrl);
        } catch (err) {
          console.error(`Error generating composite shuttle image for ${s.name}:`, err);
        }
      }

      await insertShuttle.run(
        shuttleId, s.name, s.name.toLowerCase().replace(/\s+/g, '-'),
        originCity.id, destCity.id, s.price, s.duration, s.schedule, s.availability, 
        JSON.stringify(s.availabilityDays || [0,1,2,3,4,5,6]),
        s.type, s.desc,
        s.included, s.toBring, s.luggagePolicy, s.luggageOptions,
        s.pickupInfo, s.cancellationPolicy, s.operator, s.petsAllowed,
        shuttleImage || null
      );
    }
  }

  const faqs = [
    {
      q: 'How can I book a service?',
      q_en: 'How can I book a service?',
      q_fr: 'Comment puis-je réserver un service ?',
      a: 'To book a service, click the "Book Now" button on our website. Select an available date, pickup time, enter your locations and number of seats, then proceed to payment.',
      a_en: 'To book a service, click the "Book Now" button on our website.',
      a_fr: 'Pour réserver un service, cliquez sur le bouton « Réserver » sur notre site web.',
      category: 'Booking',
    },
    {
      q: 'What payment methods are accepted?',
      q_en: 'What payment methods are accepted?',
      q_fr: 'Quels modes de paiement sont acceptés ?',
      a: 'We accept Visa and Mastercard credit/debit cards, ApplePay, GooglePay, and PayPal.',
      a_en: 'We accept Visa, Mastercard, ApplePay, GooglePay, and PayPal.',
      a_fr: 'Nous acceptons Visa, Mastercard, ApplePay, GooglePay et PayPal.',
      category: 'Payment',
    },
    {
      q: 'Can I cancel my reservation?',
      q_en: 'Can I cancel my reservation?',
      q_fr: 'Puis-je annuler ma réservation ?',
      a: 'You can cancel any service at any time. Cancellations made at least 24 hours before departure are eligible for a refund within 3-5 business days.',
      a_en: 'You can cancel any service at any time.',
      a_fr: 'Vous pouvez annuler tout service à tout moment.',
      category: 'Cancellation',
    },
    {
      q: 'What is the luggage policy?',
      q_en: 'What is the luggage policy?',
      q_fr: 'Quelle est la politique en matière de bagages ?',
      a: 'Standard luggage includes one backpack and one small carry-on bag per person. Surfboards, bicycles, or kayaks are not allowed.',
      a_en: 'One backpack and one carry-on bag per person.',
      a_fr: 'Un sac à dos et un bagage à main par personne.',
      category: 'Travel',
    },
    {
      q: 'Are pets allowed?',
      q_en: 'Are pets allowed?',
      q_fr: 'Les animaux sont-ils autorisés ?',
      a: 'Pets are not allowed on international shuttles. On domestic shuttles, small pets in carriers may be allowed.',
      a_en: 'Pets are not allowed on international shuttles.',
      a_fr: 'Les animaux ne sont pas autorisés dans les navettes internationales.',
      category: 'Travel',
    },
  ];

  const insertFaq = prepare(`INSERT INTO faqs (id, question, question_en, question_fr, answer, answer_en, answer_fr, category, "order") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const f of faqs) {
    await insertFaq.run(uuidv4(), f.q, f.q_en, f.q_fr, f.a, f.a_en, f.a_fr, f.category, 0);
  }

  await syncDatabaseImages();
  await seedSampleBookings();
  await seedSampleHostels();
  await seedDefaultSettings();

  console.log('Database seeded and images synchronized successfully!');
}


