const fs = require('fs');
const path = require('path');
const { pool } = require('./config/database');
require('dotenv').config();

async function run() {
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'migrations', '043_fcm_tokens.sql'), 'utf8');
    console.log('Running migration 043 — FCM tokens...');
    await pool.query(sql);
    console.log('Migration 043 completed successfully!');
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
run();
