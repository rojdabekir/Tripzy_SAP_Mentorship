export type ReservationCategory =
  'transport' | 'restaurant' | 'accommodation' | 'event' | 'car_rental' | 'other';

export type TransportType = 'plane' | 'train' | 'bus' | 'car' | 'ship';
export type MealType = 'breakfast' | 'brunch' | 'lunch' | 'dinner';

// Полетата, които зависят от категорията
export type ReservationField =
  'location' | 'fromPlace' | 'toPlace' | 'transportType' | 'mealType' | 'endsAt';

interface CategoryConfig {
  label: string;
  icon: string;
  startLabel: string; // как се казва "началото" за тази категория
  endLabel?: string; // как се казва "краят" (ако категорията има край)
  fromLabel?: string;
  toLabel?: string;
  fields: ReservationField[]; // кои полета се показват във формата
  required: ReservationField[]; // кои от тях са задължителни
}

// ВАЖНО: fields и required трябва да съвпадат с CATEGORY_FIELDS в server/src/routes/reservations.ts
export const RESERVATION_CATEGORIES: Record<ReservationCategory, CategoryConfig> = {
  transport: {
    label: 'Transport',
    icon: 'bi-airplane',
    startLabel: 'Departure',
    endLabel: 'Arrival',
    fromLabel: 'From',
    toLabel: 'To',
    fields: ['transportType', 'fromPlace', 'toPlace', 'endsAt'],
    required: ['transportType', 'fromPlace', 'toPlace', 'endsAt'],
  },
  restaurant: {
    label: 'Restaurant',
    icon: 'bi-fork-knife',
    startLabel: 'Reservation time',
    fields: ['location', 'mealType'],
    required: ['location', 'mealType'],
  },
  accommodation: {
    label: 'Accommodation',
    icon: 'bi-building',
    startLabel: 'Check-in',
    endLabel: 'Check-out',
    fields: ['location', 'endsAt'],
    required: ['location', 'endsAt'],
  },
  event: {
    label: 'Event',
    icon: 'bi-ticket-perforated',
    startLabel: 'Starts',
    endLabel: 'Ends',
    fields: ['location', 'endsAt'],
    required: ['location'],
  },
  car_rental: {
    label: 'Car rental',
    icon: 'bi-car-front',
    startLabel: 'Pick-up',
    endLabel: 'Return',
    fromLabel: 'Pick-up location',
    toLabel: 'Return location',
    fields: ['fromPlace', 'toPlace', 'endsAt'],
    required: ['fromPlace', 'toPlace', 'endsAt'],
  },
  other: {
    label: 'Other',
    icon: 'bi-three-dots',
    startLabel: 'Date and time',
    endLabel: 'Ends',
    fields: ['location', 'endsAt'],
    required: [],
  },
};

// масив с ключовете (в реда от обекта) за падащото меню
export const RESERVATION_CATEGORY_KEYS = Object.keys(
  RESERVATION_CATEGORIES,
) as ReservationCategory[];

export const TRANSPORT_TYPES: Record<TransportType, { label: string; icon: string }> = {
  plane: { label: 'Plane', icon: 'bi-airplane' },
  train: { label: 'Train', icon: 'bi-train-front' },
  bus: { label: 'Bus', icon: 'bi-bus-front' },
  car: { label: 'Car', icon: 'bi-car-front' },
  ship: { label: 'Ship', icon: 'bi-water' },
};
export const TRANSPORT_TYPE_KEYS = Object.keys(TRANSPORT_TYPES) as TransportType[];

export const MEAL_TYPES: Record<MealType, string> = {
  breakfast: 'Breakfast',
  brunch: 'Brunch',
  lunch: 'Lunch',
  dinner: 'Dinner',
};
export const MEAL_TYPE_KEYS = Object.keys(MEAL_TYPES) as MealType[];

export interface Reservation {
  id: number;
  category: ReservationCategory;
  title: string;
  startsAt: string; // 'YYYY-MM-DDTHH:MM'
  endsAt: string | null;
  location: string | null;
  lat: number | null;
  lng: number | null;
  fromPlace: string | null;
  toPlace: string | null;
  transportType: TransportType | null;
  mealType: MealType | null;
  tickets: ReservationTicket[];
}

export interface ReservationTicket {
  id: number;
  title: string;
  fileName: string;
}

// какво се праща към сървъра (без id и снимките)
export type ReservationInput = Omit<Reservation, 'id' | 'tickets' | 'lat' | 'lng'>;

// ВАЖНО: трябва да съвпада с TICKET_CATEGORIES в server/src/routes/reservations.ts
export const TICKET_CATEGORIES: ReservationCategory[] = ['transport', 'event'];
