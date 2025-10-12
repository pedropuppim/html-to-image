import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import sequelize from './connection.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const migrationsPath = join(__dirname, 'migrations');

async function runMigrations() {
  try {
    // Criar tabela de controle de migrations se não existir
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS SequelizeMeta (
        name VARCHAR(255) NOT NULL PRIMARY KEY
      )
    `);

    // Buscar migrations já executadas
    const [executedMigrations] = await sequelize.query(
      'SELECT name FROM SequelizeMeta ORDER BY name'
    );
    const executed = executedMigrations.map(m => m.name);

    // Buscar arquivos de migration
    const files = readdirSync(migrationsPath)
      .filter(f => f.endsWith('.js'))
      .sort();

    // Executar migrations pendentes
    for (const file of files) {
      if (!executed.includes(file)) {
        console.log(`Running migration: ${file}`);
        const migration = await import(join(migrationsPath, file));
        await migration.up(sequelize.getQueryInterface(), sequelize.constructor);
        await sequelize.query('INSERT INTO SequelizeMeta (name) VALUES (?)', {
          replacements: [file]
        });
        console.log(`✓ Migration ${file} completed`);
      }
    }

    console.log('All migrations completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

runMigrations();
