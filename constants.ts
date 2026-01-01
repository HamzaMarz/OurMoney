import { CurrencyCode, CurrencyDef, Classification } from './types';

const COMMON_CLASSES: Classification[] = [
  { id: 'good', nameAr: 'صالح', nameEn: 'Good' },
  { id: 'worn', nameAr: 'مهترئ', nameEn: 'Worn' },
  { id: 'damaged', nameAr: 'تالف', nameEn: 'Damaged' },
];

const COIN_CLASSES: Classification[] = [
    { id: 'good', nameAr: 'صالح', nameEn: 'Good' },
    { id: 'damaged', nameAr: 'تالف', nameEn: 'Damaged' },
];

export const CURRENCY_DEFINITIONS: Record<CurrencyCode, CurrencyDef> = {
  [CurrencyCode.ILS]: {
    code: CurrencyCode.ILS,
    nameAr: 'شيكل',
    nameEn: 'Shekel',
    symbol: '₪',
    categories: [
      { id: 'bank', nameAr: 'بنكي', nameEn: 'Bank', value: 0, isSpecial: true },
      { id: 'unsorted', nameAr: 'غير مفرز', nameEn: 'Unsorted', value: 0, isSpecial: true },
      {
        id: '200', nameAr: '200 شيكل', nameEn: '200 ILS', value: 200,
        types: [
          { id: 'blue', nameAr: 'أزرق', nameEn: 'Blue', classifications: COMMON_CLASSES },
          { id: 'red', nameAr: 'أحمر', nameEn: 'Red', classifications: COMMON_CLASSES },
        ]
      },
      {
        id: '100', nameAr: '100 شيكل', nameEn: '100 ILS', value: 100,
        types: [
          { id: 'yellow', nameAr: 'أصفر', nameEn: 'Yellow', classifications: COMMON_CLASSES },
          { id: 'brown', nameAr: 'بني', nameEn: 'Brown', classifications: COMMON_CLASSES },
        ]
      },
      {
        id: '50', nameAr: '50 شيكل', nameEn: '50 ILS', value: 50,
        types: [
          { id: 'green', nameAr: 'أخضر', nameEn: 'Green', classifications: COMMON_CLASSES },
          { id: 'purple', nameAr: 'بنفسجي', nameEn: 'Purple', classifications: COMMON_CLASSES },
        ]
      },
      {
        id: '20', nameAr: '20 شيكل', nameEn: '20 ILS', value: 20,
        types: [
          { id: 'red', nameAr: 'أحمر', nameEn: 'Red', classifications: COMMON_CLASSES },
          { id: 'green', nameAr: 'أخضر', nameEn: 'Green', classifications: COMMON_CLASSES },
        ]
      },
      { id: '10', nameAr: '10 شيكل', nameEn: '10 ILS', value: 10, types: [{ id: 'iron', nameAr: 'حديد', nameEn: 'Coin', classifications: COIN_CLASSES }] },
      { id: '5', nameAr: '5 شيكل', nameEn: '5 ILS', value: 5, types: [{ id: 'iron', nameAr: 'حديد', nameEn: 'Coin', classifications: COIN_CLASSES }] },
      { id: '2', nameAr: '2 شيكل', nameEn: '2 ILS', value: 2, types: [{ id: 'iron', nameAr: 'حديد', nameEn: 'Coin', classifications: COIN_CLASSES }] },
      { id: '1', nameAr: '1 شيكل', nameEn: '1 ILS', value: 1, types: [{ id: 'iron', nameAr: 'حديد', nameEn: 'Coin', classifications: COIN_CLASSES }] },
      { id: '0.5', nameAr: 'نصف شيكل', nameEn: '0.5 ILS', value: 0.5, types: [{ id: 'iron', nameAr: 'حديد', nameEn: 'Coin', classifications: COIN_CLASSES }] },
    ]
  },
  [CurrencyCode.USD]: {
    code: CurrencyCode.USD,
    nameAr: 'دولار',
    nameEn: 'Dollar',
    symbol: '$',
    categories: [
      { id: 'bank', nameAr: 'بنكي', nameEn: 'Bank', value: 0, isSpecial: true },
      { id: 'unsorted', nameAr: 'غير مفرز', nameEn: 'Unsorted', value: 0, isSpecial: true },
      {
        id: '100', nameAr: '100 دولار', nameEn: '100 USD', value: 100,
        types: [
          { id: 'new', nameAr: 'جديد', nameEn: 'New', classifications: COMMON_CLASSES },
          { id: 'old', nameAr: 'قديم', nameEn: 'Old', classifications: COMMON_CLASSES },
        ]
      },
      { id: '50', nameAr: '50 دولار', nameEn: '50 USD', value: 50, types: [{ id: 'std', nameAr: 'المعتاد', nameEn: 'Standard', classifications: COMMON_CLASSES }] },
      { id: '20', nameAr: '20 دولار', nameEn: '20 USD', value: 20, types: [{ id: 'std', nameAr: 'المعتاد', nameEn: 'Standard', classifications: COMMON_CLASSES }] },
      { id: '10', nameAr: '10 دولار', nameEn: '10 USD', value: 10, types: [{ id: 'std', nameAr: 'المعتاد', nameEn: 'Standard', classifications: COMMON_CLASSES }] },
      { id: '5', nameAr: '5 دولار', nameEn: '5 USD', value: 5, types: [{ id: 'std', nameAr: 'المعتاد', nameEn: 'Standard', classifications: COMMON_CLASSES }] },
      { id: '1', nameAr: '1 دولار', nameEn: '1 USD', value: 1, types: [{ id: 'std', nameAr: 'المعتاد', nameEn: 'Standard', classifications: COMMON_CLASSES }] },
    ]
  },
  [CurrencyCode.JOD]: {
    code: CurrencyCode.JOD,
    nameAr: 'دينار',
    nameEn: 'Dinar',
    symbol: 'JD',
    categories: [
      { id: 'bank', nameAr: 'بنكي', nameEn: 'Bank', value: 0, isSpecial: true },
      { id: 'unsorted', nameAr: 'غير مفرز', nameEn: 'Unsorted', value: 0, isSpecial: true },
      {
        id: '50', nameAr: '50 دينار', nameEn: '50 JOD', value: 50,
        types: [
          { id: 'new', nameAr: 'جديد', nameEn: 'New', classifications: COMMON_CLASSES },
          { id: 'old', nameAr: 'قديم', nameEn: 'Old', classifications: COMMON_CLASSES },
        ]
      },
      { id: '20', nameAr: '20 دينار', nameEn: '20 JOD', value: 20, types: [{ id: 'std', nameAr: 'المعتاد', nameEn: 'Standard', classifications: COMMON_CLASSES }] },
      { id: '10', nameAr: '10 دينار', nameEn: '10 JOD', value: 10, types: [{ id: 'std', nameAr: 'المعتاد', nameEn: 'Standard', classifications: COMMON_CLASSES }] },
      { id: '5', nameAr: '5 دينار', nameEn: '5 JOD', value: 5, types: [{ id: 'std', nameAr: 'المعتاد', nameEn: 'Standard', classifications: COMMON_CLASSES }] },
      { id: '1', nameAr: '1 دينار', nameEn: '1 JOD', value: 1, types: [{ id: 'std', nameAr: 'المعتاد', nameEn: 'Standard', classifications: COMMON_CLASSES }] },
    ]
  }
};
