const fs = require('fs'), path = require('path');
const { pool } = require('./config/database');
require('dotenv').config();
async function run() {
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'migrations', '044_notifications.sql'), 'utf8');
    console.log('Running migration 044 — notifications table...');
    await pool.query(sql);
    console.log('Migration 044 completed!');
  } catch (err) { console.error('Failed:', err.message); process.exitCode = 1; }
  finally { await pool.end(); }
}
run();
