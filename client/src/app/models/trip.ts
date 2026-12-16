export type TripStatus = 'upcoming' | 'current' | 'past';
export type Transport = 'plane' | 'train' | 'bus' | 'car' | 'ship';

export const TRANSPORT_INFO: Record<Transport, { label: string; icon: string }> = {
  plane: { label: 'Plane', icon: 'bi-airplane' },
  train: { label: 'Train', icon: 'bi-train-front' },
  bus: { label: 'Bus', icon: 'bi-bus-front' },
  car: { label: 'Car', icon: 'bi-car-front' },
  ship: { label: 'Ship', icon: 'bi-tsunami' },
};

export interface Trip {
  id: number;
  city: string;
  country: string;
  countryCode: string;
  image: string;
  flag: string;
  lat: number | null;
  lng: number | null;
  tags: string[];
  startDate: string;
  endDate: string;
  people: number;
  budget: number;
  from: string;
  transport: Transport;
  photoAuthor: string | null;
  photoAuthorUrl: string | null;
  photoSourceUrl: string | null;
}

// export interface CreateTripData {
//   city: string;
//   country: string;
//   countryCode: string;
//   image: string;
//   flag: string;
//   lat: number | null;
//   lng: number | null;
//   tags: string[];
//   startDate: string;
//   endDate: string;
//   people: number;
//   budget: number;
//   from: string;
//   transport: Transport;
// }

//какво изпращаме към API.
export interface CreateTripRequest {
  city: string;
  country: string;
  startDate: string;
  endDate: string;
  people: number;
  budget: number;
  from: string;
  transport: Transport;
}

export interface UpdateTripRequest {
  startDate: string;
  endDate: string;
  from: string;
  transport: Transport;
  people: number;
  budget: number;
}

export function toIsoDate(date: Date): string {
  return date.toLocaleDateString('en-CA');
}

export function getTripStatus(trip: Trip): TripStatus {
  const today = toIsoDate(new Date());

  if (today < trip.startDate) return 'upcoming';
  if (today > trip.endDate) return 'past';
  return 'current';
}

export function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function daysUntil(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((parseIsoDate(iso).getTime() - today.getTime()) / 86_400_000);
}
