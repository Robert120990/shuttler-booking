import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.join(__dirname, '..');

const sourceDb = path.join(root, 'server', 'database.sqlite');
const targetDir = path.join(root, 'server', 'initial-data');
const targetDb = path.join(targetDir, 'database.sqlite');

if (!fs.existsSync(sourceDb)) {
  console.error('❌ No se encontró server/database.sqlite para generar el snapshot.');
  process.exit(1);
}

if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

fs.copyFileSync(sourceDb, targetDb);
const stat = fs.statSync(targetDb);
console.log(`✅ Snapshot creado con éxito en server/initial-data/database.sqlite (${stat.size} bytes).`);
