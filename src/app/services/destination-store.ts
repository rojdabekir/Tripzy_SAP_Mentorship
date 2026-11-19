import { Service, computed, signal } from '@angular/core';
import { Destination } from '../models/destination';

@Service()
export class DestinationStore {
  private readonly state = signal<Destination[]>([
    {
      id: 1,
      city: 'Paris',
      country: 'France',
      duration: '4-5 days',
      budget: '€€',
      image: '/images/destinations/paris.png',
      favorite: false,
    },
    {
      id: 2,
      city: 'Rome',
      country: 'Italy',
      duration: '3-4 days',
      budget: '€€',
      image: '/images/destinations/rome.jpg',
      favorite: false,
    },
    {
      id: 3,
      city: 'Tokyo',
      country: 'Japan',
      duration: '7-10 days',
      budget: '€€€',
      image: '/images/destinations/tokyo.jpg',
      favorite: false,
    },
    {
      id: 4,
      city: 'Barcelona',
      country: 'Spain',
      duration: '4-5 days',
      budget: '€€',
      image: '/images/destinations/barcelona.jpg',
      favorite: false,
    },
    {
      id: 5,
      city: 'Lisbon',
      country: 'Portugal',
      duration: '3-4 days',
      budget: '€',
      image: '/images/destinations/lisbon.png',
      favorite: false,
    },
    {
      id: 6,
      city: 'Prague',
      country: 'Czechia',
      duration: '3-4 days',
      budget: '€',
      image: '/images/destinations/prague.png',
      favorite: false,
    },
    {
      id: 7,
      city: 'Amsterdam',
      country: 'Netherlands',
      duration: '3-4 days',
      budget: '€€',
      image: '/images/destinations/amsterdam.jpg',
      favorite: false,
    },
    {
      id: 8,
      city: 'Santorini',
      country: 'Greece',
      duration: '5-7 days',
      budget: '€€€',
      image: '/images/destinations/santorini.jpg',
      favorite: false,
    },
  ]);

  readonly destinations = this.state.asReadonly();
  readonly favorites = computed(() => this.state().filter((d) => d.favorite));

  toggleFavorite(id: number) {
    this.state.update((list) =>
      list.map((d) => (d.id === id ? { ...d, favorite: !d.favorite } : d)),
    );
  }
}
