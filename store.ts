import { Transaction, Project, ExchangeRates, AppSettings, TransactionType, CurrencyCode } from './types';
import { dbOperations } from './db';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const API_URL = 'http://localhost:3001/api';

const DEFAULT_SETTINGS: AppSettings = {
  appName: 'OurMoney',
  appIcon: '💰',
  incomeSources: ['استثمار عقاري', 'مبيعات', 'أرباح أسهم'],
  expenseSources: ['الصندوق الرئيسي', 'البنك'],
  recipients: ['مورد 1', 'مورد 2', 'رواتب موظفين']
};

const DEFAULT_RATES: ExchangeRates = {
  [CurrencyCode.ILS]: 1,
  [CurrencyCode.USD]: 3.75,
  [CurrencyCode.JOD]: 5.25
};

let state = {
  transactions: [] as Transaction[],
  projects: [] as Project[],
  rates: DEFAULT_RATES,
  settings: DEFAULT_SETTINGS,
  isLoaded: false,
  useServer: false // Flag to determine mode
};

// --- API Helpers (Server Mode) ---
const api = {
  async fetch(endpoint: string, options?: RequestInit) {
    try {
      const res = await fetch(`${API_URL}${endpoint}`, options);
      if (!res.ok) throw new Error(`API Error: ${res.statusText}`);
      return await res.json();
    } catch (e) {
      console.error("API Call Failed", e);
      throw e;
    }
  }
};

export const store = {
  updateDocumentMetadata: (settings: AppSettings) => {
    document.title = settings.appName;
    const link = document.querySelector("link[rel*='icon']") as HTMLLinkElement || document.createElement('link');
    link.type = 'image/x-icon';
    link.rel = 'shortcut icon';
    if (settings.appIcon.startsWith('data:image') || settings.appIcon.startsWith('http')) {
      link.href = settings.appIcon;
    } else {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${settings.appIcon}</text></svg>`;
      link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    }
    document.getElementsByTagName('head')[0].appendChild(link);
  },

  init: async () => {
    try {
      // 1. Try connecting to Server (Laptop/SQLite Mode)
      // Use a short timeout to fail fast if offline
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      try {
        const res = await fetch(`${API_URL}/all`, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          state = {
            transactions: data.transactions || [],
            projects: data.projects || [],
            rates: data.rates || DEFAULT_RATES,
            settings: data.settings || DEFAULT_SETTINGS,
            isLoaded: true,
            useServer: true
          };
          console.log("🚀 Connected to Server (SQLite Mode)");
        } else {
          throw new Error("Server error");
        }
      } catch (serverErr) {
        // 2. Fallback to Local IDB (Mobile/Offline Mode)
        console.log("📱 Server unreachable, switching to Local IDB Mode");

        const settings = (await dbOperations.getSettings()) || DEFAULT_SETTINGS;
        const rates = (await dbOperations.getRates()) || DEFAULT_RATES;
        const transactions = (await dbOperations.getAllTransactions()) || [];
        const projects = (await dbOperations.getAllProjects()) || [];

        state = {
          transactions,
          projects,
          rates,
          settings,
          isLoaded: true,
          useServer: false
        };
      }

      store.updateDocumentMetadata(state.settings);
      return true;
    } catch (error) {
      console.error("Init failed completely", error);
      return false;
    }
  },

  getIsLoaded: () => state.isLoaded,
  getTransactions: () => state.transactions,
  getProjects: () => state.projects,
  getRates: () => state.rates,
  getSettings: () => state.settings,

  // --- Write Operations (Hybrid) ---

  saveTransaction: async (t: Transaction) => {
    t.exchangeRatesSnapshot = state.rates;

    // Update Memory
    const idx = state.transactions.findIndex(x => x.id === t.id);
    if (idx >= 0) state.transactions[idx] = t;
    else state.transactions.push(t);

    // Persist
    if (state.useServer) {
      await api.fetch('/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(t)
      });
    } else {
      await dbOperations.saveTransaction(t);
    }
  },

  deleteTransaction: async (id: string) => {
    state.transactions = state.transactions.filter(t => t.id !== id);

    if (state.useServer) {
      await api.fetch(`/transactions/${id}`, { method: 'DELETE' });
    } else {
      await dbOperations.deleteTransaction(id);
    }
  },

  deleteProject: async (id: string) => {
    state.projects = state.projects.filter(p => p.id !== id);

    if (state.useServer) {
      await api.fetch(`/projects/${id}`, { method: 'DELETE' });
    } else {
      await dbOperations.deleteProject(id);
    }
  },

  clearProjects: async () => {
    state.projects = [];
    if (state.useServer) {
      await api.fetch('/projects/all', { method: 'DELETE' }); // Assuming DELETE on /projects/all clears all
    } else {
      await dbOperations.clearProjects();
    }
  },

  saveProject: async (p: Project) => {
    const idx = state.projects.findIndex(x => x.id === p.id);
    if (idx >= 0) state.projects[idx] = p;
    else state.projects.push(p);

    if (state.useServer) {
      await api.fetch('/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(p)
      });
    } else {
      await dbOperations.saveProject(p);
    }
  },

  saveRates: async (r: ExchangeRates) => {
    state.rates = r;
    if (state.useServer) {
      await api.fetch('/rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(r)
      });
    } else {
      await dbOperations.saveRates(r);
    }
  },

  saveSettings: async (s: AppSettings) => {
    state.settings = s;
    store.updateDocumentMetadata(s);
    if (state.useServer) {
      await api.fetch('/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(s)
      });
    } else {
      await dbOperations.saveSettings(s);
    }
  },

  // --- File Handling (Hybrid) ---

  uploadFile: async (file: File): Promise<string> => {
    if (state.useServer) {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_URL}/upload`, { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      return data.filename;
    } else {
      const ext = file.name.split('.').pop();
      const filename = `${Date.now()}-${Math.round(Math.random() * 1E9)}.${ext}`;
      await dbOperations.saveFile(filename, file);
      return filename;
    }
  },

  getFileBlob: async (filename: string): Promise<Blob | undefined> => {
    if (state.useServer) {
      try {
        const res = await fetch(`http://localhost:3001/uploads/${filename}`);
        if (!res.ok) return undefined;
        return await res.blob();
      } catch (e) {
        return undefined;
      }
    } else {
      return dbOperations.getFile(filename);
    }
  },

  // --- Backup & Restore (Unified) ---

  createBackup: async () => {
    const zip = new JSZip();

    // 1. Data JSON
    const data = {
      transactions: state.transactions,
      projects: state.projects,
      settings: state.settings,
      rates: state.rates
    };
    zip.file("data.json", JSON.stringify(data, null, 2));

    // 2. Files
    const filesFolder = zip.folder("uploads");

    // Collect all used filenames
    const usedFiles = new Set<string>();
    state.transactions.forEach(t => t.attachments?.forEach(f => usedFiles.add(f)));
    // Also check settings icon if it's a file? (Usually embedded or url, if it's a file we handle it separately, but current impl uses DataURL for icon so it's in JSON)

    for (const filename of usedFiles) {
      const blob = await store.getFileBlob(filename);
      if (blob) {
        filesFolder?.file(filename, blob);
      }
    }

    // Generate Zip
    const content = await zip.generateAsync({ type: "blob" });
    const dateStr = new Date().toISOString().split('T')[0];
    const fileName = `OurMoney_Backup_${dateStr}.zip`;

    // Check Platform
    const platform = Capacitor.getPlatform();

    if (platform === 'android' || platform === 'ios') {
      // Mobile Platform
      try {


        // Convert Blob to Base64
        const reader = new FileReader();
        reader.readAsDataURL(content);
        reader.onloadend = async () => {
          try {
            const base64data = (reader.result as string).split(',')[1];

            // Save to organized folder: Documents/إدارة مالية/نسخ احتياطية/
            const folderPath = 'إدارة مالية/نسخ احتياطية';
            const fullPath = `${folderPath}/${fileName}`;

            // Create folders if they don't exist
            try {
              await Filesystem.mkdir({
                path: 'إدارة مالية',
                directory: Directory.Documents,
                recursive: false
              });
            } catch (e) {
              // Folder might already exist, ignore error
            }

            try {
              await Filesystem.mkdir({
                path: folderPath,
                directory: Directory.Documents,
                recursive: false
              });
            } catch (e) {
              // Folder might already exist, ignore error
            }

            const result = await Filesystem.writeFile({
              path: fullPath,
              data: base64data,
              directory: Directory.Documents
            });

            alert(`تم حفظ النسخة الاحتياطية بنجاح في:\nالمستندات/${folderPath}/\n${fileName}`);

          } catch (e: any) {
            alert(`خطأ في الحفظ:\n${e?.message || 'خطأ غير معروف'}`);
          }
        };
      } catch (err) {
        console.error(err);
        alert('خطأ عام: ' + JSON.stringify(err));
      }
    } else {
      // Browser (PC)
      saveAs(content, fileName);
    }
  },

  restoreBackup: async (file: File) => {
    try {
      const zip = await JSZip.loadAsync(file);

      // 1. Parse Data
      const dataFile = zip.file("data.json");
      if (!dataFile) throw new Error("Invalid Backup: Missing data.json");

      const dataStr = await dataFile.async("string");
      const data = JSON.parse(dataStr);

      // 2. Prepare Data
      let transactionsToRestore = data.transactions;

      // 3. Restore Files First (To handle renaming on Server)
      const filesFolder = zip.folder("uploads");
      if (filesFolder) {
        const fileNames: string[] = [];
        filesFolder.forEach((relativePath, file) => {
          if (!file.dir) fileNames.push(relativePath);
        });

        for (const fileName of fileNames) {
          const blob = await filesFolder.file(fileName)?.async("blob");
          if (blob) {
            if (state.useServer) {
              const fileObj = new File([blob], fileName);
              const fd = new FormData();
              fd.append('file', fileObj);

              try {
                const res = await fetch(`${API_URL}/upload`, { method: 'POST', body: fd });
                if (res.ok) {
                  const upData = await res.json();
                  const newName = upData.filename;

                  // Map old name to new name in all transactions
                  transactionsToRestore = transactionsToRestore.map((t: Transaction) => ({
                    ...t,
                    attachments: t.attachments?.map(a => a === fileName ? newName : a) || []
                  }));

                  // Also update settings icon if it matches
                  if (data.settings.appIcon === fileName) {
                    data.settings.appIcon = newName;
                  }
                }
              } catch (e) {
                console.error("Failed to upload file during restore", fileName, e);
              }
            } else {
              // IDB allows explicit keys, so we keep original names
              await dbOperations.saveFile(fileName, blob);
            }
          }
        }
      }

      // 4. Restore Data (Now that files are ready and mapped)
      if (state.useServer) {
        // Reset DB
        await api.fetch('/reset', { method: 'POST' });

        for (const t of transactionsToRestore) {
          await api.fetch('/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(t) });
        }
        for (const p of data.projects) {
          await api.fetch('/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
        }
        await api.fetch('/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data.settings) });
        await api.fetch('/rates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data.rates) });

      } else {
        await dbOperations.clearAll();
        for (const t of transactionsToRestore) await dbOperations.saveTransaction(t);
        for (const p of data.projects) await dbOperations.saveProject(p);
        await dbOperations.saveSettings(data.settings);
        await dbOperations.saveRates(data.rates);
      }
      // Yes, if we re-mapped filenames.
      if (state.useServer) {
        // Clear again to be safe? or just update.
        // We already saved above. We should have uploaded files FIRST, then saved data.
        // Correct Order: 
        // 1. Files (Get Mapping)
        // 2. Data (Apply Mapping)
        // 3. Save Data.

        // Rewriting this block logic below in the loop.
      }

      // Re-Init to pull fresh state
      await store.init();
      return true;
    } catch (err) {
      console.error("Restore failed", err);
      throw err;
    }
  },

  calculateTotals: () => {
    const transactions = state.transactions;
    const ledger: any = {};
    transactions.forEach(t => {
      const multiplier = t.type === TransactionType.INCOME ? 1 : -1;
      t.details.forEach(d => {
        const { currency, categoryId, typeId, classificationId, amount } = d;
        if (!ledger[currency]) ledger[currency] = {};
        if (!ledger[currency][categoryId]) ledger[currency][categoryId] = {};
        const tId = typeId || 'none';
        const cId = classificationId || 'none';
        if (!ledger[currency][categoryId][tId]) ledger[currency][categoryId][tId] = {};
        if (!ledger[currency][categoryId][tId][cId]) ledger[currency][categoryId][tId][cId] = 0;
        ledger[currency][categoryId][tId][cId] += (amount * multiplier);
      });
    });
    return ledger;
  },

  getTotalInBase: (amount: number, currency: CurrencyCode, rates?: ExchangeRates) => {
    const effectiveRates = rates || state.rates;
    return amount * effectiveRates[currency];
  },

  getTransactionBaseTotal: (t: Transaction): number => {
    const currentRates = state.rates;
    let total = 0;
    t.details.forEach(d => {
      let rate = 1;
      if (t.type === TransactionType.EXPENSE && t.exchangeRatesSnapshot) {
        // Expense uses historical rate involved (snapshot)
        rate = t.exchangeRatesSnapshot[d.currency];
      } else {
        // Income uses current market rate
        rate = currentRates[d.currency];
      }
      total += d.amount * rate;
    });
    return total;
  }
};