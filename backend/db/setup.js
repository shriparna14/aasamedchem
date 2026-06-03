const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;

// Parse the connection string to connect to the default 'postgres' database first
// e.g. postgres://postgres:shri0987@localhost:5432/aasamedchem -> postgres://postgres:shri0987@localhost:5432/postgres
const getBaseUrl = (url) => {
  const parts = url.split('/');
  parts[parts.length - 1] = 'postgres';
  return parts.join('/');
};

const setupDatabase = async () => {
  console.log('==================================================');
  console.log(' AasaMedChem Database Initialization Utility');
  console.log('==================================================\n');

  const defaultDbUrl = getBaseUrl(connectionString);
  console.log(`Connecting to default database: ${defaultDbUrl.replace(/:[^:@]+@/, ':****@')}`);
  
  const client = new Client({ connectionString: defaultDbUrl });
  
  try {
    await client.connect();
    
    // Check if target database 'aasamedchem' exists
    const checkDbRes = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = 'aasamedchem'"
    );

    if (checkDbRes.rows.length === 0) {
      console.log("Database 'aasamedchem' does not exist. Creating database...");
      // CREATE DATABASE cannot run inside a transaction block or using normal parameterized query in some drivers, run direct query
      await client.query('CREATE DATABASE aasamedchem');
      console.log("Database 'aasamedchem' created successfully.");
    } else {
      console.log("Database 'aasamedchem' already exists.");
    }
  } catch (error) {
    console.error('Error during database check/creation:', error);
  } finally {
    await client.end();
  }

  // Connect to target database 'aasamedchem' and run init.sql
  console.log(`\nConnecting to target database: ${connectionString.replace(/:[^:@]+@/, ':****@')}`);
  const targetClient = new Client({ connectionString });

  try {
    await targetClient.connect();
    console.log('Connected to database. Reading schema from init.sql...');

    const initSqlPath = path.join(__dirname, 'init.sql');
    const sql = fs.readFileSync(initSqlPath, 'utf8');

    console.log('Initializing schema tables and indexing...');
    await targetClient.query(sql);
    console.log('Database schema and mock seed data loaded successfully!');

  } catch (error) {
    console.error('Error loading schema queries:', error);
  } finally {
    await targetClient.end();
    console.log('\n==================================================');
    console.log(' Setup completed.');
    console.log('==================================================');
  }
};

setupDatabase();
