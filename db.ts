import { openDB, DBSchema } from 'idb';
import { Transaction, Project, ExchangeRates, AppSettings } from './types';

interface AppDB extends DBSchema {
  transactions: {
    key: string;
    value: Transaction;
  };
  projects: {
    key: string;
    value: Project;
  };
  settings: {
    key: string;
    value: AppSettings;
  };
  rates: {
    key: string;
    value: ExchangeRates;
  };
  files: {
    key: string;
    value: Blob;
  };
}

const DB_NAME = 'alkhaznah-db';
const DB_VERSION = 2; // Incremented to ensure schema is fresh

export const initDB = async () => {
  return openDB<AppDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('transactions')) {
        db.createObjectStore('transactions', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('projects')) {
        db.createObjectStore('projects', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings'); // Out-of-line keys
      }
      if (!db.objectStoreNames.contains('rates')) {
        db.createObjectStore('rates'); // Out-of-line keys
      }
      if (!db.objectStoreNames.contains('files')) {
        db.createObjectStore('files'); // Out-of-line keys (filename)
      }
    },
  });
};

export const dbOperations = {
  async getAllTransactions() {
    const db = await initDB();
    return db.getAll('transactions');
  },
  async saveTransaction(t: Transaction) {
    const db = await initDB();
    return db.put('transactions', t);
  },
  async deleteTransaction(id: string) {
    const db = await initDB();
    return db.delete('transactions', id);
  },

  async getAllProjects() {
    const db = await initDB();
    return db.getAll('projects');
  },
  async saveProject(p: Project) {
    const db = await initDB();
    return db.put('projects', p);
  },

  async deleteProject(id: string) {
    const db = await initDB();
    return db.delete('projects', id);
  },

  async clearProjects() {
    const db = await initDB();
    return db.clear('projects');
  },

  async getSettings() {
    const db = await initDB();
    return db.get('settings', 'main');
  },
  async saveSettings(s: AppSettings) {
    const db = await initDB();
    return db.put('settings', s, 'main');
  },

  async getRates() {
    const db = await initDB();
    return db.get('rates', 'current');
  },
  async saveRates(r: ExchangeRates) {
    const db = await initDB();
    return db.put('rates', r, 'current');
  },

  // Files
  async saveFile(filename: string, blob: Blob) {
    const db = await initDB();
    return db.put('files', blob, filename);
  },
  async getFile(filename: string) {
    const db = await initDB();
    return db.get('files', filename);
  },
  async getAllFiles() {
      const db = await initDB();
      const keys = await db.getAllKeys('files');
      const files: Record<string, Blob> = {};
      for (const key of keys) {
          const blob = await db.get('files', key);
          if (blob) files[key.toString()] = blob;
      }
      return files;
  },
  
  // Clear All (for Restore)
  async clearAll() {
      const db = await initDB();
      await db.clear('transactions');
      await db.clear('projects');
      await db.clear('settings');
      await db.clear('rates');
      await db.clear('files');
  }
};
