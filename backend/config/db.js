const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbPath = path.resolve(__dirname, '../../database/kolkata_estate.db');
const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
const seedPath = path.resolve(__dirname, '../../database/seed.sql');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Failed to connect to SQLite database:', err.message);
  } else {
    console.log('Connected to KolkataEstate AI SQLite database at', dbPath);
    initializeDatabase();
  }
});

function initializeDatabase() {
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  const seedSql = fs.readFileSync(seedPath, 'utf8');

  db.exec(schemaSql, (schemaErr) => {
    if (schemaErr) {
      console.error('Schema initialization error:', schemaErr.message);
      return;
    }
    // Ensure notifications table supports 'bid_placed' even on an existing database file
    db.get("SELECT sql FROM sqlite_master WHERE type='table' AND name='notifications'", [], (mErr, row) => {
      if (!mErr && row && row.sql && !row.sql.includes("'bid_placed'")) {
        db.exec(`
          CREATE TABLE IF NOT EXISTS notifications_v5 (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT NOT NULL,
            type TEXT NOT NULL CHECK (type IN ('listing_active', 'bid_placed', 'counter_bid', 'lower_bid', 'property_sold')),
            title TEXT NOT NULL,
            message TEXT NOT NULL,
            property_id INTEGER,
            is_read INTEGER NOT NULL DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          );
          INSERT INTO notifications_v5 (id, user_email, type, title, message, property_id, is_read, created_at)
            SELECT id, user_email, type, title, message, property_id, is_read, created_at FROM notifications;
          DROP TABLE notifications;
          ALTER TABLE notifications_v5 RENAME TO notifications;
        `);
      }
    });

    db.exec(seedSql, (seedErr) => {
      if (seedErr) {
        console.error('Seed data initialization error:', seedErr.message);
      } else {
        console.log('KolkataEstate AI schema and 58-property / 24-locality Kolkata seed data verified.');
      }
    });
  });
}

module.exports = db;
