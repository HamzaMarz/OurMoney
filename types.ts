export enum CurrencyCode {
  ILS = 'ILS',
  USD = 'USD',
  JOD = 'JOD'
}

export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE'
}

export interface Classification {
  id: string;
  nameAr: string;
  nameEn: string;
}

export interface Type {
  id: string;
  nameAr: string;
  nameEn: string;
  classifications?: Classification[]; // Optional because some types might not have classifications
}

export interface Category {
  id: string;
  nameAr: string;
  nameEn: string;
  value: number; // e.g., 200, 100, 0 for Bank/Unsorted
  isSpecial?: boolean; // True for Bank/Unsorted
  types?: Type[];
}

export interface CurrencyDef {
  code: CurrencyCode;
  nameAr: string;
  nameEn: string;
  symbol: string;
  categories: Category[];
}

export interface MoneyDetail {
  currency: CurrencyCode;
  categoryId: string;
  typeId?: string;
  classificationId?: string;
  amount: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  date: string;
  updatedAt: string;
  sourceId?: string; // For Income
  recipientId?: string; // For Expense
  projectId?: string;
  details: MoneyDetail[];
  totalBaseAmount: number; // Calculated based on rate at time of transaction (or current for View)
  exchangeRatesSnapshot?: ExchangeRates; // Snapshot of rates at creation/update time
  notes?: string;
  attachments?: string[]; // URLs or Filenames
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export interface AppSettings {
  appName: string;
  appIcon: string; // emoji or url
  incomeSources: string[];
  expenseSources: string[];
  recipients: string[];
}

export interface ExchangeRates {
  [CurrencyCode.ILS]: number; // Always 1
  [CurrencyCode.USD]: number;
  [CurrencyCode.JOD]: number;
}

export interface UserProfile {
  name: string;
  email: string;
  avatar?: string;
}
