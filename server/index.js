const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { getDb, initDB } = require('./database');

const app = express();
const PORT = 3001;

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Configure Multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- Endpoints ---

// Get All Data (for initial load)
app.get('/api/all', async (req, res) => {
  try {
    const db = await getDb();

    const transactions = await db.all('SELECT * FROM transactions');
    const projects = await db.all('SELECT * FROM projects');
    const settingsRow = await db.get('SELECT data FROM settings WHERE id = 1');
    const ratesRows = await db.all('SELECT * FROM rates');

    // Parse JSON fields
    const parsedTransactions = transactions.map(t => ({
      ...t,
      details: JSON.parse(t.details || '[]'),
      exchangeRatesSnapshot: t.exchangeRatesSnapshot ? JSON.parse(t.exchangeRatesSnapshot) : undefined,
      attachments: t.attachments ? JSON.parse(t.attachments) : undefined
    }));

    const settings = settingsRow ? JSON.parse(settingsRow.data) : {};

    const rates = {};
    ratesRows.forEach(r => {
      rates[r.currency] = r.rate;
    });

    res.json({
      transactions: parsedTransactions,
      projects,
      settings,
      rates
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Transactions
app.post('/api/transactions', async (req, res) => {
  try {
    const db = await getDb();
    const newTx = req.body;

    // Check if exists
    const existing = await db.get('SELECT id FROM transactions WHERE id = ?', newTx.id);

    if (existing) {
      await db.run(`
        UPDATE transactions SET 
          type = ?, date = ?, updatedAt = ?, sourceId = ?, recipientId = ?, projectId = ?, 
          totalBaseAmount = ?, notes = ?, details = ?, exchangeRatesSnapshot = ?, attachments = ?
        WHERE id = ?
      `,
        newTx.type, newTx.date, newTx.updatedAt, newTx.sourceId, newTx.recipientId, newTx.projectId,
        newTx.totalBaseAmount, newTx.notes, JSON.stringify(newTx.details),
        JSON.stringify(newTx.exchangeRatesSnapshot), JSON.stringify(newTx.attachments),
        newTx.id
      );
    } else {
      await db.run(`
        INSERT INTO transactions (id, type, date, updatedAt, sourceId, recipientId, projectId, totalBaseAmount, notes, details, exchangeRatesSnapshot, attachments)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        newTx.id, newTx.type, newTx.date, newTx.updatedAt, newTx.sourceId, newTx.recipientId, newTx.projectId,
        newTx.totalBaseAmount, newTx.notes, JSON.stringify(newTx.details),
        JSON.stringify(newTx.exchangeRatesSnapshot), JSON.stringify(newTx.attachments)
      );
    }

    // Return all transactions (to match previous behavior, though inefficient)
    // Optimization: In a real app, we'd return just the saved one, but the frontend expects the full list or we need to check store.ts
    // store.ts expects: res.json(db.transactions); -> It expects the full list!
    // Let's fetch all and return
    const all = await db.all('SELECT * FROM transactions');
    const parsed = all.map(t => ({
      ...t,
      details: JSON.parse(t.details || '[]'),
      exchangeRatesSnapshot: t.exchangeRatesSnapshot ? JSON.parse(t.exchangeRatesSnapshot) : undefined,
      attachments: t.attachments ? JSON.parse(t.attachments) : undefined
    }));
    res.json(parsed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/transactions/:id', async (req, res) => {
  try {
    const db = await getDb();
    await db.run('DELETE FROM transactions WHERE id = ?', req.params.id);

    // Return all
    const all = await db.all('SELECT * FROM transactions');
    const parsed = all.map(t => ({
      ...t,
      details: JSON.parse(t.details || '[]'),
      exchangeRatesSnapshot: t.exchangeRatesSnapshot ? JSON.parse(t.exchangeRatesSnapshot) : undefined,
      attachments: t.attachments ? JSON.parse(t.attachments) : undefined
    }));
    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Projects
app.post('/api/projects', async (req, res) => {
  try {
    const db = await getDb();
    const newProj = req.body;

    const existing = await db.get('SELECT id FROM projects WHERE id = ?', newProj.id);

    if (existing) {
      await db.run('UPDATE projects SET name = ?, description = ?, createdAt = ? WHERE id = ?',
        newProj.name, newProj.description, newProj.createdAt, newProj.id
      );
    } else {
      await db.run('INSERT INTO projects (id, name, description, createdAt) VALUES (?, ?, ?, ?)',
        newProj.id, newProj.name, newProj.description, newProj.createdAt
      );
    }

    const all = await db.all('SELECT * FROM projects');
    res.json(all);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/projects/all', async (req, res) => {
  try {
    const db = await getDb();
    await db.run('DELETE FROM projects');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/projects/:id', async (req, res) => {
  try {
    const db = await getDb();
    await db.run('DELETE FROM projects WHERE id = ?', req.params.id);
    const all = await db.all('SELECT * FROM projects');
    res.json(all);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Settings
app.post('/api/settings', async (req, res) => {
  try {
    const db = await getDb();
    await db.run('INSERT OR REPLACE INTO settings (id, data) VALUES (1, ?)', JSON.stringify(req.body));

    const row = await db.get('SELECT data FROM settings WHERE id = 1');
    res.json(JSON.parse(row.data));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Upload
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  res.json({ filename: req.file.filename });
});

// Rates
app.post('/api/rates', async (req, res) => {
  try {
    const db = await getDb();
    const rates = req.body;

    // Use transaction for atomicity
    await db.run('BEGIN TRANSACTION');
    await db.run('DELETE FROM rates'); // Clear old rates or just update? The input is the full object.
    // Actually, let's just upsert each
    for (const [currency, rate] of Object.entries(rates)) {
      await db.run('INSERT OR REPLACE INTO rates (currency, rate) VALUES (?, ?)', currency, rate);
    }
    await db.run('COMMIT');

    const rows = await db.all('SELECT * FROM rates');
    const newRates = {};
    rows.forEach(r => newRates[r.currency] = r.rate);
    res.json(newRates);
  } catch (err) {
    await db.run('ROLLBACK'); // In case db was defined
    res.status(500).json({ error: err.message });
  }
});

// Reset (For Restore)
app.post('/api/reset', async (req, res) => {
  try {
    const db = await getDb();
    await db.run('DELETE FROM transactions');
    await db.run('DELETE FROM projects');
    await db.run('DELETE FROM settings');
    await db.run('DELETE FROM rates');
    // Optionally clear uploads folder content if needed, but for now we just keep them (new files will overwrite if same name)
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});