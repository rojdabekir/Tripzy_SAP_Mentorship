import { Service, signal } from '@angular/core';
import { toIsoDate, Trip } from '../models/trip';

function fromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

@Service()
export class TripStore {
  //примерни данни по-късно ще идват от формуляра за  създаване на trip
  private readonly state = signal<Trip[]>([
    {
      id: 1,
      city: 'Paris',
      country: 'France',
      flag: '/images/flags/france.png',
      image: '/images/destinations/paris.png',
      startDate: fromToday(20),
      endDate: fromToday(27),
      people: 2,
      budget: '€€',
      tags: ['Nature', 'Culture', 'Landscapes'],
      from: 'Sofia',
      transport: { label: 'Plane', icon: 'bi-airplane' },
    },
    {
      id: 2,
      city: 'Rome',
      country: 'Italy',
      flag: '/images/flags/italy.png',
      image: '/images/destinations/rome.jpg',
      startDate: fromToday(-2),
      endDate: fromToday(4),
      people: 4,
      budget: '€€€',
      tags: ['History', 'Food'],
      from: 'Sofia',
      transport: { label: 'Plane', icon: 'bi-airplane' },
    },
    {
      id: 3,
      city: 'Barcelona',
      country: 'Spain',
      flag: '/images/flags/spain.png',
      image: '/images/destinations/barcelona.jpg',
      startDate: fromToday(-40),
      endDate: fromToday(-33),
      people: 3,
      budget: '€',
      tags: ['Beach', 'Culture', 'Food'],
      from: 'Plovdiv',
      transport: { label: 'Car', icon: 'bi-car-front' },
    },
    {
      id: 4,
      city: 'Tokyo',
      country: 'Japan',
      flag: '/images/flags/japan.png',
      image: '/images/destinations/tokyo.jpg',
      startDate: fromToday(60),
      endDate: fromToday(70),
      people: 2,
      budget: '€€€',
      tags: ['Culture', 'City life'],
      from: 'Sofia',
      transport: { label: 'Plane', icon: 'bi-airplane' },
    },
  ]);

  readonly trips = this.state.asReadonly();

  remove(id: number) {
    this.state.update((list) => list.filter((trip) => trip.id !== id));
  }
}
