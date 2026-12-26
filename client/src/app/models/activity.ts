export type ActivityCategory =
  'sightseeing' | 'museum' | 'hiking' | 'beach' | 'shopping' | 'food' | 'other';

// стойностите трябва да съвпадат с CHECK в базата и CATEGORIES в рутера
export const ACTIVITY_CATEGORIES: Record<ActivityCategory, { label: string; icon: string }> = {
  sightseeing: { label: 'Sightseeing', icon: 'bi-camera' },
  museum: { label: 'Museum visit', icon: 'bi-bank' },
  hiking: { label: 'Hiking', icon: 'bi-signpost-split' },
  beach: { label: 'Beach', icon: 'bi-umbrella' },
  shopping: { label: 'Shopping', icon: 'bi-bag' },
  food: { label: 'Food', icon: 'bi-fork-knife' },
  other: { label: 'Other', icon: 'bi-three-dots' },
};

// масив с ключовете (в реда от обекта) за падащото меню
export const ACTIVITY_CATEGORY_KEYS = Object.keys(ACTIVITY_CATEGORIES) as ActivityCategory[];

export interface Activity {
  id: number;
  title: string;
  category: ActivityCategory;
  date: string; // 'YYYY-MM-DD'
  startTime: string | null; // 'HH:MM'
  endTime: string | null;
  location: string | null;
  lat: number | null;
  lng: number | null;
}

// какво се праща към сървъра (без id)
export type ActivityInput = Omit<Activity, 'id' | 'lat' | 'lng'>;
