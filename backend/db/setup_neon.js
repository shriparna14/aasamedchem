const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const connectionString = process.env.DATABASE_URL;

const setupNeonDatabase = async () => {
  console.log('Setting up Neon database...');

  if (!connectionString) {
    console.error('Error: DATABASE_URL is not defined in backend/.env.');
    process.exit(1);
  }

  console.log(`Connecting to database...`);
  
  const client = new Client({
    connectionString,
    ssl: {
      rejectUnauthorized: false
    }
  });

  try {
    await client.connect();
    console.log('Connected successfully!');

    const initSqlPath = path.join(__dirname, 'init.sql');
    const sql = fs.readFileSync(initSqlPath, 'utf8');

    console.log('Running schema initialization...');
    await client.query(sql);
    console.log('Database setup completed successfully.');

  } catch (error) {
    console.error('Database setup failed:', error.message || error);
    if (connectionString && (connectionString.includes('localhost') || connectionString.includes('127.0.0.1')) && error.message && error.message.includes('SSL')) {
      console.log('\nTip: You are pointing to localhost. Local PostgreSQL usually does not have SSL enabled.');
      console.log('Use "npm run setup" to initialize locally.');
    }
    process.exit(1);
  } finally {
    await client.end();
  }
};

setupNeonDatabase();
