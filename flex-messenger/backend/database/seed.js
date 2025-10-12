import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import sequelize from './connection.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const seedersPath = join(__dirname, 'seeders');

async function runSeeders() {
  try {
    // Buscar arquivos de seeder
    const files = readdirSync(seedersPath)
      .filter(f => f.endsWith('.js'))
      .sort();

    // Executar seeders
    for (const file of files) {
      console.log(`Running seeder: ${file}`);
      const seeder = await import(join(seedersPath, file));
      await seeder.up(sequelize.getQueryInterface(), sequelize.constructor);
      console.log(`✓ Seeder ${file} completed`);
    }

    console.log('All seeders completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeder error:', error);
    process.exit(1);
  }
}

runSeeders();
