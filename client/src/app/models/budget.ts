export type BudgetCategory =
  | 'transport'
  | 'accommodation'
  | 'food'
  | 'souvenirs'
  | 'clothes'
  | 'activities'
  | 'tickets'
  | 'insurance'
  | 'fees'
  | 'other';

// ключовете трябва да съвпадат с CHECK в базата и CATEGORIES в рутера
export const BUDGET_CATEGORIES: Record<BudgetCategory, { label: string; icon: string }> = {
  transport: { label: 'Transport', icon: 'bi-airplane' },
  accommodation: { label: 'Accommodation', icon: 'bi-building' },
  food: { label: 'Food', icon: 'bi-fork-knife' },
  souvenirs: { label: 'Souvenirs', icon: 'bi-gift' },
  clothes: { label: 'Clothes', icon: 'bi-handbag' },
  activities: { label: 'Activities', icon: 'bi-life-preserver' },
  tickets: { label: 'Event tickets', icon: 'bi-ticket-perforated' },
  insurance: { label: 'Insurance', icon: 'bi-shield-check' },
  fees: { label: 'Fees', icon: 'bi-receipt' },
  other: { label: 'Other', icon: 'bi-three-dots' },
};

// масив с ключовете (в реда от обекта) за падащото меню
export const BUDGET_CATEGORY_KEYS = Object.keys(BUDGET_CATEGORIES) as BudgetCategory[];

export interface BudgetItem {
  id: number;
  item: string;
  category: BudgetCategory;
  price: number;
}

// какво се праща към сървъра (без id)
export type BudgetInput = Omit<BudgetItem, 'id'>;
