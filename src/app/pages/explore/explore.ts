import { Component, computed, inject, signal } from '@angular/core';
import { ServiceCard } from '../../components/service-card/service-card';
import { TripCard } from '../../components/trip-card/trip-card';
import { TRAVEL_CATEGORIES } from '../../data/travel-services';
import { DestinationStore } from '../../services/destination-store';

@Component({
  imports: [TripCard, ServiceCard],
  selector: 'app-explore',
  styleUrl: './explore.css',
  templateUrl: './explore.html',
})
export class Explore {
  store = inject(DestinationStore);
  categories = TRAVEL_CATEGORIES;

  query = signal('');
  showAll = signal(false);

  inspirations = computed(() => {
    const all = this.store.destinations();
    const q = this.query().trim().toLowerCase();

    if (q) {
      return all.filter(
        (d) => d.city.toLowerCase().includes(q) || d.country.toLowerCase().includes(q),
      );
    }
    return this.showAll() ? all : all.slice(0, 4);
  });

  onSearch(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }
}
