const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');
const fs = require('fs').promises;

const DB_FILE = path.join(__dirname, 'database.sqlite');
const JSON_DB_FILE = path.join(__dirname, 'db.json');

let db;

async function initDB() {
    db = await open({
        filename: DB_FILE,
        driver: sqlite3.Database
    });

    await db.exec(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      type TEXT,
      date TEXT,
      updatedAt TEXT,
      sourceId TEXT,
      recipientId TEXT,
      projectId TEXT,
      totalBaseAmount REAL,
      notes TEXT,
      details TEXT, -- JSON
      exchangeRatesSnapshot TEXT, -- JSON
      attachments TEXT -- JSON
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT,
      description TEXT,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data TEXT -- JSON
    );

    CREATE TABLE IF NOT EXISTS rates (
      currency TEXT PRIMARY KEY,
      rate REAL
    );
  `);

    // Check if we need to migrate from db.json or seed initial data
    const transactionsCount = await db.get('SELECT count(*) as count FROM transactions');

    if (transactionsCount.count === 0) {
        console.log('Database empty, checking for db.json or seeding defaults...');
        let initialData;

        try {
            const fileData = await fs.readFile(JSON_DB_FILE, 'utf-8');
            initialData = JSON.parse(fileData);
            console.log('Found db.json, migrating data...');
        } catch (e) {
            console.log('No db.json found, using defaults.');
            initialData = {
                transactions: [],
                projects: [],
                rates: { ILS: 1, USD: 3.75, JOD: 5.25 },
                settings: {
                    appName: 'Al-Khaznah Pro',
                    appIcon: '💰',
                    incomeSources: ['استثمار عقاري', 'مبيعات', 'أرباح أسهم'],
                    expenseSources: ['الصندوق الرئيسي', 'البنك'],
                    recipients: ['مورد 1', 'مورد 2', 'رواتب موظفين']
                }
            };
        }

        // Migrate Transactions
        if (initialData.transactions && initialData.transactions.length > 0) {
            const stmt = await db.prepare(`
        INSERT INTO transactions (id, type, date, updatedAt, sourceId, recipientId, projectId, totalBaseAmount, notes, details, exchangeRatesSnapshot, attachments)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
            for (const t of initialData.transactions) {
                await stmt.run(
                    t.id, t.type, t.date, t.updatedAt, t.sourceId, t.recipientId, t.projectId, t.totalBaseAmount, t.notes,
                    JSON.stringify(t.details), JSON.stringify(t.exchangeRatesSnapshot), JSON.stringify(t.attachments)
                );
            }
            await stmt.finalize();
        }

        // Migrate Projects
        if (initialData.projects && initialData.projects.length > 0) {
            const stmt = await db.prepare('INSERT INTO projects (id, name, description, createdAt) VALUES (?, ?, ?, ?)');
            for (const p of initialData.projects) {
                await stmt.run(p.id, p.name, p.description, p.createdAt);
            }
            await stmt.finalize();
        }

        // Migrate Settings
        if (initialData.settings) {
            await db.run('INSERT OR REPLACE INTO settings (id, data) VALUES (1, ?)', JSON.stringify(initialData.settings));
        }

        // Migrate Rates
        if (initialData.rates) {
            const stmt = await db.prepare('INSERT OR REPLACE INTO rates (currency, rate) VALUES (?, ?)');
            for (const [currency, rate] of Object.entries(initialData.rates)) {
                await stmt.run(currency, rate);
            }
            await stmt.finalize();
        }
    }
}

async function getDb() {
    if (!db) await initDB();
    return db;
}

module.exports = {
    getDb,
    initDB
};
