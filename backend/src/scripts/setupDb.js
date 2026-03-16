/**
 * Run this once to create DB, tables, views, and seed data.
 * Usage: node src/scripts/setupDb.js
 */
const mysql = require('mysql2/promise');
const fs    = require('fs');
const path  = require('path');
require('dotenv').config();

async function setup() {
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST     || 'localhost',
    port:     process.env.DB_PORT     || 3306,
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  console.log('✅ Connected to MySQL');

  // Create database
  const dbName = process.env.DB_NAME || 'baseball_db';
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${dbName}\``);
  console.log(`✅ Database '${dbName}' ready`);

  const sqlDir = path.join(__dirname, '../../sql');

  for (const file of ['schema.sql', 'views.sql', 'seed.sql']) {
    const sql = fs.readFileSync(path.join(sqlDir, file), 'utf8');
    await conn.query(sql);
    console.log(`✅ Executed ${file}`);
  }

  await conn.end();
  console.log('\n🎉 Database setup complete! You can now start the server with: npm run dev');
}

setup().catch(err => {
  console.error('❌ Setup failed:', err.message);
  process.exit(1);
});
