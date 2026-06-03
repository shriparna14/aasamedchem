const { Pool } = require('pg');
require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';
const connectionString = process.env.DATABASE_URL;

// Neon DB and other cloud Postgres instances require SSL enabled.
const pool = new Pool({
  connectionString,
  ssl: isProduction || (connectionString && connectionString.includes('neon.tech'))
    ? { rejectUnauthorized: false }
    : false,
});

pool.on('connect', () => {
  console.log('Database connected successfully');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle database client', err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
