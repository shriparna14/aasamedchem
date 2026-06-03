const { Pool } = require('pg');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('Error: DATABASE_URL environment variable is not defined.');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: connectionString.includes('neon.tech') ? { rejectUnauthorized: false } : false,
});

async function runMigration() {
  console.log('Connecting to database and running migrations...');
  const client = await pool.connect();
  try {
    // 1. Add status column with CHECK constraint if it doesn't exist
    await client.query(`
      ALTER TABLE products 
      ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' 
      CHECK (status IN ('ACTIVE', 'OUT_OF_STOCK', 'DISCONTINUED'));
    `);
    console.log('Success: Added status column to products table.');

    // 2. Set default status to OUT_OF_STOCK for existing products with 0 or negative inventory
    const updateResult = await client.query(`
      UPDATE products 
      SET status = 'OUT_OF_STOCK' 
      WHERE inventory_quantity <= 0 AND status = 'ACTIVE';
    `);
    console.log(`Success: Set status to OUT_OF_STOCK for ${updateResult.rowCount} products with zero inventory.`);

  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration();
