export type ChecklistCategory =
  'documents' | 'clothing' | 'toiletries' | 'health' | 'electronics' | 'money' | 'other';

export interface ChecklistItem {
  id: number;
  item: string;
  category: ChecklistCategory;
  checked: boolean;
}

export const CHECKLIST_CATEGORIES: Record<ChecklistCategory, { label: string; icon: string }> = {
  documents: { label: 'Documents', icon: 'bi-file-earmark-text' },
  clothing: { label: 'Clothing', icon: 'bi-bag' },
  toiletries: { label: 'Toiletries', icon: 'bi-droplet' },
  health: { label: 'Health', icon: 'bi-capsule' },
  electronics: { label: 'Electronics', icon: 'bi-phone' },
  money: { label: 'Money', icon: 'bi-cash-coin' },
  other: { label: 'Other', icon: 'bi-three-dots' },
};
